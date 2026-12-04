from flask import Blueprint, jsonify,request
import os
from dotenv import load_dotenv
import requests
import psycopg2
import time
from psycopg2.extras import RealDictCursor
from psycopg2.extras import Json
from statistics import mean

QUEUES = {
    400: "Normal Draft",
    420: "Ranked Solo/Duo",
    430: "Normal Blind",
    440: "Ranked Flex",
    450: "ARAM",
    490: "Quickplay",
    1700: "Arena",
}

overview_bp = Blueprint('overview',__name__)
load_dotenv()
api_key=os.getenv("RIOT_API")

def get_conn():
    return psycopg2.connect(
        dbname=os.getenv("DB_NAME"),
        user=os.getenv("DB_USER"),
        password=os.getenv("DB_PASSWORD"),
        host=os.getenv("DB_HOST"),
        port=os.getenv("DB_PORT"),
        cursor_factory=RealDictCursor,
    )

@overview_bp.route('/api/overview/gamestatbar/<puuid>', methods=['GET'])
def compute_overview_stats(puuid):
    queue_filter = request.args.get('queueFilter','all')
    game_count = request.args.get('gameCount',50, type=int)

    filters = []
    params = [puuid]

    if queue_filter != 'all':
        filters.append('queue_id = %s')
        params.append(int(queue_filter))

    clause = "".join(f" AND {condition}" for condition in filters)

    params.append(game_count)

    conn = get_conn()
    cursor = conn.cursor()

    cursor.execute(f"""
        SELECT match_id
        FROM summoner_matches
        WHERE puuid = %s {clause}
        ORDER BY game_creation DESC
        LIMIT %s;
    """, params)

    match_ids = cursor.fetchall()


    wins = 0
    losses = 0
    winrate = 0
    kills = []
    deaths = []
    assists = []
    cs_per_minute = []
    kp_list = []
    vision_per_minute = []


    for match in match_ids:

        cursor.execute("""
            SELECT *
            FROM cached_matches
            WHERE match_id = %s
        """,[match["match_id"]])

        data = cursor.fetchone()

        match_data = data["raw"]

        me = next(p for p in match_data["info"]["participants"] if p["puuid"] == puuid)


        if(me["win"]):
            wins += 1
        else:
            losses += 1


        kills.append(int(me["kills"]))
        deaths.append(int(me["deaths"]))
        assists.append(int(me["assists"]))

        cs_per_minute.append(round((me["totalMinionsKilled"] + me["neutralMinionsKilled"]) / (match_data["info"]["gameDuration"]/60),1))

        team_kills = sum(p["kills"] for p in match_data["info"]["participants"] if p["teamId"] == me["teamId"])
        kp_list.append(round(((me["kills"] + me["assists"]) / team_kills) * 100, 1) if team_kills > 0 else 0)


        vision_per_minute.append(me["visionScore"] / (match_data["info"]["gameDuration"] / 60))

    winrate = round((wins / (wins + losses)) * 100, 1) if wins else 0

    avg_kills = round(mean(kills), 2) if kills else 0
    avg_deaths = round(mean(deaths), 2) if deaths else 0
    avg_assists = round(mean(assists), 2) if assists else 0
    kda = round((avg_kills + avg_assists) /avg_deaths,2)

    avg_cs_per_minute = round(mean(cs_per_minute),1)

    avg_kp = round(mean(kp_list),) if kp_list else 0

    avg_vision_score = round(mean(vision_per_minute), 2) if vision_per_minute else 0

    #return jsonify(match_data)

    return jsonify({
        "wins": wins,
        "losses": losses,
        "winrate": winrate,
        "averageKills": avg_kills,
        "averageDeaths": avg_deaths,
        "averageAssits": avg_assists,
        "kda": kda,
        "csPerMinute": avg_cs_per_minute,
        "killParticipation": avg_kp,
        "visionPerMinute": avg_vision_score
    })


