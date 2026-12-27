from flask import Blueprint, jsonify, request
from dotenv import load_dotenv
from psycopg2.extras import RealDictCursor
import psycopg2
import os
import time

match_history_tab_bp = Blueprint('match_history_tab',__name__)
load_dotenv()
API_KEY = load_dotenv('RIOT_API')

QUEUE_NAMES = {420: "Ranked Solo", 440: "Ranked Flex", 400: "Normal Draft",
               430: "Normal Blind", 450: "ARAM", 490: "Quickplay"}


def get_conn():
    return psycopg2.connect(
        dbname= os.getenv('DB_NAME'),
        user= os.getenv('DB_USER'),
        password= os.getenv('DB_PASSWORD'),
        host= os.getenv('DB_HOST'),
        port= os.getenv('DB_PORT'),
        cursor_factory=RealDictCursor
    )


def get_match_ids(cursor,puuid):

    game_filter = request.args.get('queueFilter','all')
    game_count = max(1, min(request.args.get('gameCount', 50, type=int), 100))

    filter = []
    params = [puuid]

    if game_filter != 'all':
        filter.append('queue_id = %s')
        params.append(int(game_filter))

    clause = "".join(f" AND {condition}" for condition in filter)
    params.append(game_count)

    cursor.execute(f"""
        SELECT match_id
        FROM summoner_matches
        WHERE puuid = %s {clause}
        ORDER BY game_creation DESC
        LIMIT %s
    """,params)

    return cursor.fetchall()

def get_cached_matches(cursor,match_ids):

    match_ids.reverse()
    id_list = [ m['match_id'] for m in match_ids]

    cursor.execute("""
        SELECT match_id, raw
        FROM cached_matches
        WHERE match_id = any(%s)
        """,[id_list])

    cached = {row['match_id']:row['raw'] for row in cursor.fetchall() if row["raw"]["info"]["gameDuration"] >= 300}

    return cached

def time_ago(end_ms):
    seconds = int(time.time() - end_ms / 1000)

    if seconds < 3600:
        return f"{max(seconds // 60, 1)}m ago"
    if seconds < 86400:
        return f"{seconds // 3600}h ago"
    return f"{seconds // 86400}d ago"

def get_game_duration(game_duration):
    minutes, seconds = divmod(game_duration,60)
    formatted = f"{minutes}:{seconds:02d}"

    return formatted


def build_teams(info, puuid):
    participants = info["participants"]
    minutes = max(info["gameDuration"] / 60, 1)
    top_damage = max(p["totalDamageDealtToChampions"] for p in participants) or 1
    teams = []

    for team_id, side in ((100, "Blue side"), (200, "Red side")):
        members = [p for p in participants if p["teamId"] == team_id]
        team_kills = sum(p["kills"] for p in members)
        players = []

        for p in members:
            takedowns = p["kills"] + p["assists"]
            cs = p["totalMinionsKilled"] + p["neutralMinionsKilled"]
            damage = p["totalDamageDealtToChampions"]

            players.append({
                "name": p.get("riotIdGameName") or p.get("summonerName"),
                "tag": p.get("riotIdTagline", ""),
                "isPlayer": p["puuid"] == puuid,
                "champion": p["championName"],
                "level": p["champLevel"],
                "spells": [p["summoner1Id"], p["summoner2Id"]],
                "keystone": p["perks"]["styles"][0]["selections"][0]["perk"],
                "kills": p["kills"],
                "deaths": p["deaths"],
                "assists": p["assists"],
                "kp": round(takedowns / max(team_kills, 1) * 100),
                "kda": round(takedowns / max(p["deaths"], 1), 2),
                "damage": damage,
                "damagePct": round(damage / top_damage * 100),
                "cs": cs,
                "csPerMin": round(cs / minutes, 1),
                "vision": p["visionScore"],
                "items": [p[f"item{i}"] for i in range(7)],
            })

        teams.append({
            "side": side,
            "win": members[0]["win"],
            "kills": team_kills,
            "players": players,
        })

    return teams

@match_history_tab_bp.route('/api/match_history_tab/history/<puuid>',methods=['GET'])
def get_match_history(puuid):
    try:
        conn = get_conn()
        cursor = conn.cursor()
        match_ids = get_match_ids(cursor,puuid)
        cached_matches = get_cached_matches(cursor,match_ids)

        result = []
        for match in match_ids:
            match_data = cached_matches.get(match['match_id'])

            if match_data is None:
                continue
            
            me = next((p for p in match_data["info"]["participants"] if p["puuid"] == puuid),None)
            
            if me is None:
                continue

            matchId = match_data["metadata"]["matchId"]
            queueType = match_data["info"]["queueId"]
            timeAgo = time_ago(match_data["info"]["gameEndTimestamp"])
            isWin = me["win"]
            gameDuration = get_game_duration(match_data["info"]["gameDuration"])
            champion = me["championName"]
            level = me["champLevel"]

            summoner_spell_1 = me["summoner1Id"]
            summoner_spell_2 = me["summoner2Id"]

            summonerSpells = [summoner_spell_1,summoner_spell_2]

            styles = me["perks"]["styles"]
            primary_style = next(s for s in styles if s["description"] == "primaryStyle")

            keystone = primary_style["selections"][0]["perk"]
            secondaryTree = next(s["style"] for s in styles if s["description"] == "subStyle")

            kills = me["kills"]
            deaths = me["deaths"]
            assists = me["assists"]
            kda = round((kills+assists)/(deaths or 1),2)

            team_kills = {}
            for p in match_data["info"]["participants"]:
                tid = p["teamId"]
                team_kills[tid] = team_kills.get(tid, 0) + p["kills"]

            my_team_kills = team_kills[me["teamId"]]
            kp = round(((me["kills"] + me["assists"]) / max(1, my_team_kills)) * 100)

            cs = me["totalMinionsKilled"] + me["neutralMinionsKilled"]
            csPerMinute = round(cs/(match_data["info"]["gameDuration"]/60),1)
            visionScore = me["visionScore"]
            items = [me[f"item{i}"] for i in range(6)]
            trinket = me["item6"]

            teams = build_teams(match_data["info"],puuid)

            result.append({
                "matchId": matchId,
                "queue": QUEUE_NAMES.get(queueType, "Other"),
                "timeAgo": timeAgo,
                "win": isWin,
                "duration": gameDuration,
                "champion": champion,
                "level": level,
                "spells": summonerSpells,
                "keystone": keystone,
                "secondaryTree": secondaryTree,
                "kills": kills,
                "deaths": deaths,
                "assists": assists,
                "kda": kda,
                "kp": kp,
                "cs": cs,
                "csPerMin": csPerMinute,
                "vision": visionScore,
                "items": items,
                "trinket": trinket,
                "teams": build_teams(match_data["info"], puuid),
            })
    finally:
        cursor.close()
        conn.close()

    return jsonify(result)