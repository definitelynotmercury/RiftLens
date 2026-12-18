from flask import Blueprint, jsonify, request
import os
from dotenv import load_dotenv
import requests
import psycopg2
import time
from psycopg2.extras import RealDictCursor
from psycopg2.extras import Json
from statistics import mean
import math

QUEUES = {
    400: "Normal Draft",
    420: "Ranked Solo/Duo",
    430: "Normal Blind",
    440: "Ranked Flex",
    450: "ARAM",
    490: "Quickplay",
    1700: "Arena",
}

overview_tab_bp = Blueprint('overview_tab', __name__)
load_dotenv()
api_key = os.getenv("RIOT_API")


def get_conn():
    return psycopg2.connect(
        dbname=os.getenv("DB_NAME"),
        user=os.getenv("DB_USER"),
        password=os.getenv("DB_PASSWORD"),
        host=os.getenv("DB_HOST"),
        port=os.getenv("DB_PORT"),
        cursor_factory=RealDictCursor,
    )


def get_match_ids(cursor, puuid):
    queue_filter = request.args.get('queueFilter', 'all')
    game_count = max(1, min(request.args.get('gameCount', 50, type=int), 100))

    filters = []
    params = [puuid]

    if queue_filter != 'all':
        filters.append('queue_id = %s')
        params.append(int(queue_filter))

    clause = "".join(f" AND {condition}" for condition in filters)

    params.append(game_count)

    cursor.execute(f"""
        SELECT match_id
        FROM summoner_matches
        WHERE puuid = %s {clause}
        ORDER BY game_creation DESC
        LIMIT %s;
    """, params)

    return cursor.fetchall()


@overview_tab_bp.route('/api/overview/gamestatbar/<puuid>', methods=['GET'])
def compute_overview_stats(puuid):
    conn = get_conn()
    try:
        cursor = conn.cursor()

        match_ids = get_match_ids(cursor, puuid)

        wins = 0
        losses = 0
        winrate = 0
        kills = []
        deaths = []
        assists = []
        cs_per_minute = []
        kp_list = []
        vision_per_minute = []

        id_list = [m["match_id"] for m in match_ids]

        cursor.execute("""
            SELECT match_id, raw
            FROM cached_matches
            WHERE match_id = ANY(%s)
        """, [id_list])

        cached = {row["match_id"]: row["raw"] for row in cursor.fetchall()}

        for match in match_ids:

            match_data = cached.get(match["match_id"])

            if match_data is None:
                continue

            me = next((p for p in match_data["info"]["participants"] if p["puuid"] == puuid), None)

            if me is None:
                continue

            if match_data["info"]["gameDuration"] < 300:  # skip remakes
                continue

            if me["win"]:
                wins += 1
            else:
                losses += 1

            kills.append(int(me["kills"]))
            deaths.append(int(me["deaths"]))
            assists.append(int(me["assists"]))

            cs_per_minute.append(round((me["totalMinionsKilled"] + me["neutralMinionsKilled"]) / (match_data["info"]["gameDuration"] / 60), 1))

            team_kills = sum(p["kills"] for p in match_data["info"]["participants"] if p["teamId"] == me["teamId"])
            kp_list.append(round(((me["kills"] + me["assists"]) / team_kills) * 100, 1) if team_kills > 0 else 0)

            vision_per_minute.append(me["visionScore"] / (match_data["info"]["gameDuration"] / 60))

        winrate = round((wins / (wins + losses)) * 100, 1) if wins else 0

        avg_kills = round(mean(kills), 2) if kills else 0
        avg_deaths = round(mean(deaths), 2) if deaths else 0
        avg_assists = round(mean(assists), 2) if assists else 0
        kda = round((avg_kills + avg_assists) / (avg_deaths or 1), 2)

        avg_cs_per_minute = round(mean(cs_per_minute), 1) if cs_per_minute else 0

        avg_kp = round(mean(kp_list)) if kp_list else 0

        avg_vision_score = round(mean(vision_per_minute), 2) if vision_per_minute else 0

        return jsonify({
            "wins": wins,
            "losses": losses,
            "winrate": winrate,
            "averageKills": avg_kills,
            "averageDeaths": avg_deaths,
            "averageAssists": avg_assists,
            "kda": kda,
            "csPerMinute": avg_cs_per_minute,
            "killParticipation": avg_kp,
            "visionPerMinute": avg_vision_score
        })
    finally:
        conn.close()


@overview_tab_bp.route('/api/overview/championpoolstats/<puuid>', methods=['GET'])
def compute_champion_pool_stats(puuid):
    conn = get_conn()
    try:
        cursor = conn.cursor()

        match_ids = get_match_ids(cursor, puuid)

        champion_stats = {}

        id_list = [m["match_id"] for m in match_ids]

        cursor.execute("""
            SELECT match_id, raw
            FROM cached_matches
            WHERE match_id = ANY(%s)
        """, [id_list])

        cached = {row["match_id"]: row["raw"] for row in cursor.fetchall()}

        for match in match_ids:

            match_data = cached.get(match["match_id"])

            if match_data is None:
                continue

            me = next((p for p in match_data["info"]["participants"] if p["puuid"] == puuid), None)

            if me is None:
                continue

            if match_data["info"]["gameDuration"] < 300:  # skip remakes
                continue

            champ_id = me["championId"]

            if champ_id not in champion_stats:
                champion_stats[champ_id] = {
                    "championId": champ_id,
                    "championName": me["championName"],
                    "games": 0,
                    "wins": 0,
                    "losses": 0,
                    "totalKills": 0,
                    "totalDeaths": 0,
                    "totalAssists": 0,
                    "totalCSperMinute": 0
                }

            champion_stats[champ_id]["games"] += 1

            if me["win"]:
                champion_stats[champ_id]["wins"] += 1
            else:
                champion_stats[champ_id]["losses"] += 1

            champion_stats[champ_id]["totalKills"] += me["kills"]
            champion_stats[champ_id]["totalDeaths"] += me["deaths"]
            champion_stats[champ_id]["totalAssists"] += me["assists"]
            champion_stats[champ_id]["totalCSperMinute"] += round((me["totalMinionsKilled"] + me["neutralMinionsKilled"]) / (match_data["info"]["gameDuration"] / 60), 1)

        for champ in champion_stats.values():

            champ["winrate"] = round((champ["wins"] / champ["games"]) * 100)

            champ["averageKills"] = round(champ["totalKills"] / champ["games"], 1)
            del champ["totalKills"]

            champ["averageDeath"] = round(champ["totalDeaths"] / champ["games"], 1)
            del champ["totalDeaths"]

            champ["averageAssists"] = round(champ["totalAssists"] / champ["games"], 1)
            del champ["totalAssists"]

            champ["kda"] = round((champ["averageKills"] + champ["averageAssists"]) / (champ["averageDeath"] or 1), 2)

            champ["averageCSperMinute"] = round(champ["totalCSperMinute"] / champ["games"], 1)
            del champ["totalCSperMinute"]

        result = sorted(champion_stats.values(), key=lambda c: c["games"], reverse=True)
        return jsonify(result)
    finally:
        conn.close()


@overview_tab_bp.route('/api/overview/matchupstats/<puuid>', methods=['GET'])
def compute_matchups_stats(puuid):
    conn = get_conn()
    try:
        cursor = conn.cursor()

        match_ids = get_match_ids(cursor, puuid)

        matchup_stats = {}

        id_list = [m["match_id"] for m in match_ids]

        cursor.execute("""
            SELECT match_id, raw
            FROM cached_matches
            WHERE match_id = ANY(%s)
        """, [id_list])

        cached = {row["match_id"]: row["raw"] for row in cursor.fetchall()}

        for match in match_ids:

            match_data = cached.get(match["match_id"])

            if match_data is None:
                continue

            me = next((p for p in match_data["info"]["participants"] if p["puuid"] == puuid), None)

            if me is None:
                continue

            if match_data["info"]["gameDuration"] < 300:  # skip remakes
                continue

            my_teamId = me["teamId"]
            my_position = me["teamPosition"]

            if not my_position:  # ARAM / Arena have no positions
                continue

            for p in match_data["info"]["participants"]:
                if p["teamPosition"] == my_position and p["teamId"] != my_teamId:
                    champ_id = p["championId"]
                    my_champ_id = me["championId"]

                    if champ_id not in matchup_stats:
                        matchup_stats[champ_id] = {
                            "championId": champ_id,
                            "championName": p["championName"],
                            "games": 0,
                            "yourWins": 0,
                            "yourLosses": 0,
                            "myKills": 0,
                            "myDeaths": 0,
                            "myAssists": 0,
                        }

                    matchup_stats[champ_id]["games"] += 1

                    if p["win"]:
                        matchup_stats[champ_id]["yourLosses"] += 1
                    else:
                        matchup_stats[champ_id]["yourWins"] += 1

                    matchup_stats[champ_id]["myKills"] += me["kills"]
                    matchup_stats[champ_id]["myDeaths"] += me["deaths"]
                    matchup_stats[champ_id]["myAssists"] += me["assists"]

        for champ_id in list(matchup_stats.keys()):
            if matchup_stats[champ_id]["games"] < 2:
                del matchup_stats[champ_id]

        for champ in matchup_stats.values():
            champ["winrate"] = round((champ["yourWins"] / champ["games"]) * 100)
            average_kills = round((champ["myKills"] / champ["games"]), 2)
            average_deaths = round((champ["myDeaths"] / champ["games"]), 2)
            average_assists = round((champ["myAssists"] / champ["games"]), 2)

            del champ["myKills"]
            del champ["myDeaths"]
            del champ["myAssists"]
            champ["kda"] = round((average_kills + average_assists) / (average_deaths or 1), 2)

        result = sorted(matchup_stats.values(), key=lambda c: c["winrate"], reverse=False)
        return jsonify(result)
    finally:
        conn.close()


@overview_tab_bp.route('/api/overview/patchstats/<puuid>', methods=['GET'])
def compute_patch_stats(puuid):
    conn = get_conn()
    try:
        cursor = conn.cursor()

        match_ids = get_match_ids(cursor, puuid)

        patch_stats = {}

        id_list = [m["match_id"] for m in match_ids]

        cursor.execute("""
            SELECT match_id, raw
            FROM cached_matches
            WHERE match_id = ANY(%s)
        """, [id_list])

        cached = {row["match_id"]: row["raw"] for row in cursor.fetchall()}

        for match in match_ids:

            match_data = cached.get(match["match_id"])

            if match_data is None:
                continue

            me = next((p for p in match_data["info"]["participants"] if p["puuid"] == puuid), None)

            if me is None:
                continue

            if match_data["info"]["gameDuration"] < 300:  # skip remakes
                continue

            patch_ver = match_data["info"]["gameVersion"]

            patch_ver = patch_ver.split('.')
            patch_ver = patch_ver[0] + "." + patch_ver[1]

            if patch_ver not in patch_stats:
                patch_stats[patch_ver] = {
                    "patchVersion": patch_ver,
                    "games": 0,
                    "wins": 0,
                    "kills": 0,
                    "deaths": 0,
                    "assists": 0,
                    "champions_played": {}
                }

            patch_stats[patch_ver]["games"] += 1

            if me["win"]:
                patch_stats[patch_ver]["wins"] += 1

            patch_stats[patch_ver]["kills"] += me["kills"]
            patch_stats[patch_ver]["deaths"] += me["deaths"]
            patch_stats[patch_ver]["assists"] += me["assists"]

            champion_id = me["championId"]
            champion_name = me["championName"]

            if champion_id not in patch_stats[patch_ver]["champions_played"]:
                patch_stats[patch_ver]["champions_played"][champion_id] = {
                    "championId": champion_id,
                    "championName": champion_name,
                    "games": 0
                }

            patch_stats[patch_ver]["champions_played"][champion_id]["games"] += 1

        for patch in patch_stats.values():
            patch["winrate"] = round((patch["wins"] / patch["games"]) * 100)
            average_kills = round((patch["kills"] / patch["games"]), 2)
            average_deaths = round((patch["deaths"] / patch["games"]), 2)
            average_assists = round((patch["assists"] / patch["games"]), 2)

            patch["kda"] = round((average_kills + average_assists) / (average_deaths or 1), 2)

            del patch["kills"]
            del patch["deaths"]
            del patch["assists"]

            patch["champions_played"] = sorted(patch["champions_played"].values(), key=lambda c: c["games"], reverse=True)[:3]

        return jsonify(list(patch_stats.values()))
    finally:
        conn.close()