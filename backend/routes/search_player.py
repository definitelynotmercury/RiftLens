from flask import Blueprint, jsonify,request
import os
from dotenv import load_dotenv
import requests
import psycopg2
import time
from psycopg2.extras import RealDictCursor
from psycopg2.extras import Json

search_player_bp = Blueprint('search_player', __name__)
load_dotenv()
api_key = os.getenv("RIOT_API")

REGION_MAP = {
    "NA": "americas",
    "BR": "americas",
    "LAN": "americas",
    "LAS": "americas",

    "EUW": "europe",
    "EUNE": "europe",
    "ME": "europe",
    "RU": "europe",
    "TR": "europe",

    "KR": "asia",
    "JP": "asia",

    "OCE": "sea",
    "SEA": "sea",   
    "TW": "sea",    
    "VN": "sea"     
}

PLATFORM_MAP = {
    "NA": "na1",
    "BR": "br1",
    "LAN": "la1",
    "LAS": "la2",

    "EUW": "euw1",
    "EUNE": "eun1",
    "ME": "me1",
    "RU": "ru",
    "TR": "tr1",

    "KR": "kr",
    "JP": "jp1",

    "OCE": "oc1",
    "SEA": "sg2",
    "TW": "tw2",
    "VN": "vn2"
}

def get_conn():
    return psycopg2.connect(
        dbname=os.getenv("DB_NAME"),
        user=os.getenv("DB_USER"),
        password=os.getenv("DB_PASSWORD"),
        host=os.getenv("DB_HOST"),
        port=os.getenv("DB_PORT"),
        cursor_factory=RealDictCursor,
    )

def account_region(match_region: str) -> str:
    return "asia" if match_region == "sea" else match_region

@search_player_bp.route('/api/lookup_player', methods=['POST'])
def lookup_player():
    print("LOOKUP ROUTE HIT")
    data = request.get_json()

    server = data['selectedRegion']
    match_region = REGION_MAP[server]
    acc_region = account_region(match_region)
    game_name = data['gameName']
    tagline = data['tagline']

    conn = get_conn()
    cursor = conn.cursor(cursor_factory=RealDictCursor)
    cursor.execute("SELECT * FROM summoners WHERE game_name = %s and tagline = %s and server =%s", (game_name,tagline,server))
    summoner = cursor.fetchone()

    if summoner is None:
        accountv1_url = f"https://{acc_region}.api.riotgames.com/riot/account/v1/accounts/by-riot-id/{game_name}/{tagline}?api_key={api_key}"
        account_res = requests.get(accountv1_url)

        if account_res.status_code == 404:
            cursor.close()
            conn.close()
            return jsonify({"error": "not_found"}), 404

        if account_res.status_code != 200:
            cursor.close()
            conn.close()
            return jsonify({"error": "riot_api_error"}), 502

        puuid = account_res.json()["puuid"]

        cursor.execute("""
            INSERT INTO summoners (puuid, game_name, tagline, server)
            VALUES (%s, %s, %s, %s)
            ON CONFLICT (puuid)
            DO UPDATE SET
                game_name = EXCLUDED.game_name,
                tagline   = EXCLUDED.tagline,
                server    = EXCLUDED.server;
        """, (puuid, game_name, tagline, server))
        conn.commit()
    else:
        puuid = summoner["puuid"]


    platform = PLATFORM_MAP[server]
    leaguev4_url = f"https://{platform}.api.riotgames.com/lol/league/v4/entries/by-puuid/{puuid}?api_key={api_key}"
    entries = requests.get(leaguev4_url)
    
    if entries.status_code == 200:
        for entry in entries.json():
            cursor.execute("""
                SELECT lp, wins, losses FROM ranked_snapshots
                WHERE puuid = %s and queue_type = %s
                ORDER BY captured_at DESC LIMIT 1
            """,(puuid, entry["queueType"]))
            last = cursor.fetchone()

            if last is None or (last["lp"], last["wins"], last["losses"]) != (entry["leaguePoints"], entry["wins"], entry["losses"]):
                cursor.execute("""
                    INSERT INTO ranked_snapshots
                        (puuid, queue_type, tier, division, lp, wins, losses)
                    VALUES (%s,%s,%s,%s,%s,%s,%s)
                """,(puuid, entry["queueType"], entry["tier"], entry["rank"], entry["leaguePoints"], entry["wins"], entry["losses"]))
            conn.commit()

    summonerv4_url = f"https://{platform}.api.riotgames.com/lol/summoner/v4/summoners/by-puuid/{puuid}?api_key={api_key}"
    res = requests.get(summonerv4_url)

    if res.status_code == 200:
        info = res.json()
        cursor.execute("""
            UPDATE summoners
            SET profile_icon_id = %s, summoner_level = %s
            WHERE puuid = %s
        """, (info["profileIconId"], info["summonerLevel"], puuid))
        conn.commit()

    match_count_limiter = data['gameLimit']

    matchv5_url = f"https://{match_region}.api.riotgames.com/lol/match/v5/matches/by-puuid/{puuid}/ids?start=0&count={match_count_limiter}&api_key={api_key}"
    matches = requests.get(matchv5_url).json()

    cursor.execute(
        "SELECT match_id FROM summoner_matches WHERE puuid = %s AND match_id = ANY(%s)",
        (puuid, matches)
    )
    rows = cursor.fetchall()
    saved_ids = {row["match_id"] for row in rows}
    new_ids = {m for m in matches if m not in saved_ids}

    for match_id in new_ids:
        match_url = f"https://{match_region}.api.riotgames.com/lol/match/v5/matches/{match_id}?api_key={api_key}"
        res = requests.get(match_url)
    
        if res.status_code == 429:
                time.sleep(int(res.headers.get("Retry-After", 5)))
                res = requests.get(match_url)

        if res.status_code != 200:
            continue

        match_data = res.json()
        me = next(p for p in match_data["info"]["participants"] if p["puuid"] == puuid)

        cursor.execute("""
            INSERT INTO cached_matches (match_id,raw)
            VALUES (%s,%s)
            ON CONFLICT (match_id) DO NOTHING
        """,(match_id, Json(match_data)))

        cursor.execute("""
            INSERT INTO summoner_matches (puuid, match_id, champion, kills, deaths, assists, win, game_creation, queue_id)
            VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s)
            ON CONFLICT (puuid, match_id) DO NOTHING
        """,(puuid, match_id, me["championName"], me["kills"], me["deaths"], me["assists"], me["win"], match_data["info"]["gameCreation"], match_data["info"]["queueId"]))
        conn.commit()

    cursor.close()
    conn.close()

    return jsonify(puuid,match_region, game_name, tagline)

@search_player_bp.route('/api/player/<region>/<game_name>/<tagline>', methods=['GET'])
def get_player(region, game_name, tagline):
    games = request.args.get("games", 50, type=int)
    conn = get_conn()
    cursor = conn.cursor()

    cursor.execute("""
        SELECT puuid, game_name, tagline, server, profile_icon_id, summoner_level
        FROM summoners
        WHERE server = %s and lower(game_name) = lower(%s) and lower(tagline) = lower(%s)
    """,(region, game_name, tagline))
    summoner = cursor.fetchone()

    if summoner is None:
        return jsonify({"error": "not_found"}), 404

    ranked = []
    if summoner is not None:
        cursor.execute("""
            SELECT DISTINCT ON (queue_type)
                   queue_type, tier, division, lp, wins, losses
            FROM ranked_snapshots
            WHERE puuid = %s
            ORDER BY queue_type, captured_at DESC
        """, (summoner["puuid"],))
        ranked = cursor.fetchall()

    cursor.execute("""
            SELECT count(*) AS games_loaded FROM (
                SELECT 1 FROM summoner_matches
                WHERE puuid = %s
                ORDER BY game_creation DESC
                LIMIT %s
            ) AS latest
        """, (summoner["puuid"], games))
    games_loaded = cursor.fetchone()["games_loaded"]


    cursor.close()
    conn.close()

    return jsonify({
        "puuid": summoner["puuid"],
        "gameName": summoner["game_name"],
        "tagline": summoner["tagline"],
        "region": summoner["server"],
        "profileIconId": summoner["profile_icon_id"],
        "summonerLevel": summoner["summoner_level"],
        "ranked": ranked,
        "gamesLoaded": games_loaded,
    })