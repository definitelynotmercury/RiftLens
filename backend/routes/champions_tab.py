from flask import Blueprint, jsonify, request
from dotenv import load_dotenv
import os
import psycopg2
from statistics import mean
from psycopg2.extras import RealDictCursor


champions_tab_bp = Blueprint('champions_tab',__name__)
load_dotenv()
api_key = load_dotenv('RIOT_API')

def get_conn():
    return psycopg2.connect(
        dbname=os.getenv('DB_NAME'),
        user=os.getenv('DB_USER'),
        password=os.getenv('DB_PASSWORD'),
        host=os.getenv('DB_HOST'),
        port=os.getenv('DB_PORT'),
        cursor_factory=RealDictCursor
    )

def get_match_ids(cursor,puuid):

    game_filter = request.args.get('queueFilter','all')
    game_count = request.args.get('gameCount',50,type=int)

    filter = []
    params = [puuid]

    if game_filter != 'all':
        filter.append('queue_id = %s')
        params.append(game_filter,type=int)

    clause = "".join(f" AND {condition}" for condition in filter)
    params.append(game_count)

    cursor.execute(f"""
        SELECT match_id
        FROM summoner_matches
        WHERE puuid = %s {clause}
        ORDER BY game_creation
        LIMIT %s
    """,params)

    return cursor.fetchall()



@champions_tab_bp.route('/api/champions_tab/champions/<puuid>',methods=['GET'])
def get_champions(puuid):
    try:
        conn = get_conn()
        cursor = conn.cursor()

        match_ids = get_match_ids(cursor,puuid)

        id_list = [ m["match_id"] for m in match_ids]

        cursor.execute("""
                SELECT match_id, raw
                FROM cached_matches
                WHERE match_id = any(%s)
        """,[id_list])

        cached_matches = { row['match_id']:row['raw'] for row in cursor.fetchall()}

        champions = {}

        for match in match_ids:
            match_data = cached_matches.get(match["match_id"])

            if match_data is None:
                continue

            me = next((p for p in match_data["info"]["participants"] if p["puuid"] == puuid),None)

            if me is None:
                continue

            if match_data["info"]["gameDuration"] < 300:
                continue

            champ_id = me["championId"]

            if champ_id not in champions:
                champions[champ_id] = {
                    "championId":champ_id,
                    "championName": me["championName"],
                    "games":0,
                    "wins" :0
                }

            champions[champ_id]["games"] += 1

            if me["win"]:
                champions[champ_id]["wins"] += 1

        for champ in champions.values():
            champ["winrate"] = round((champ["wins"]/champ["games"])*100)
            del champ["wins"]

        result = sorted(champions.values(), key=lambda c:c["games"], reverse=True)
    finally:
        cursor.close()
        conn.close()



    return jsonify(result)

@champions_tab_bp.route('/api/champions_tab/summary/<puuid>/<champ_id>',methods=['GET'])
def get_summary(puuid,champ_id):
    try:
        conn = get_conn()
        cursor = conn.cursor()

        match_ids = get_match_ids(cursor,puuid)

        id_list = [match['match_id'] for match in match_ids]

        cursor.execute("""
            SELECT match_id, raw
            FROM cached_matches
            WHERE match_id = any(%s)
        """,[id_list])

        cached_matches = {row['match_id']:row['raw'] for row in cursor.fetchall()}

        summary_stats = {
            "games":0,
            "wins":0,
            "losses":0,
            "total_cs_per_minute":0,
            "winsByGameDuration": {
                "lessThan20Minutes":0,
                "20-25Minutes":0,
                "25-30Minutes":0,
                "30-35Minutes":0,
                "moreThan35Minutes":0
            },
            "lossesByGameDuration": {
                "lessThan20Minutes":0,
                "20-25Minutes":0,
                "25-30Minutes":0,
                "30-35Minutes":0,
                "moreThan35Minutes":0
            }
        }
        count = 0
        for match in match_ids:

            match_data = cached_matches.get(match['match_id'])

            if match_data is None:
                continue

            me = next((p for p in match_data["info"]["participants"] if p["puuid"] == puuid),None)

            if me is None:
                continue

            if match_data["info"]["gameDuration"] < 300:
                continue


            if int(champ_id) == me['championId']:
                summary_stats["championId"] = champ_id
                summary_stats["championName"] = me["championName"]
                summary_stats["games"] += 1
                summary_stats["wins"] += 1 if me["win"] else 0
                summary_stats["losses"] += 0 if me["win"] else 1
                summary_stats["total_cs_per_minute"] += round((me["totalMinionsKilled"]+me["neutralMinionsKilled"])/(match_data["info"]["gameDuration"]/60),2)

                if me["win"] and (match_data["info"]["gameDuration"]/60) <20:

                    summary_stats["winsByGameDuration"]["lessThan20Minutes"] += 1

                elif me["win"] and (match_data["info"]["gameDuration"]/60) < 25:

                    summary_stats["winsByGameDuration"]["20-25Minutes"] += 1

                elif me["win"] and (match_data["info"]["gameDuration"]/60) < 30:

                    summary_stats["winsByGameDuration"]["25-30Minutes"] += 1

                elif me["win"] and (match_data["info"]["gameDuration"]/60) < 35:
                     
                     summary_stats["winsByGameDuration"]["30-35Minutes"] += 1

                elif me["win"] and (match_data["info"]["gameDuration"]/60) > 35:

                    summary_stats["winsByGameDuration"]["moreThan35Minutes"] += 1
                else:
                    if me["win"] == False and (match_data["info"]["gameDuration"]/60) <20:
                    
                        summary_stats["lossesByGameDuration"]["lessThan20Minutes"] += 1
                    
                    elif me["win"] == False and (match_data["info"]["gameDuration"]/60) <25:
                    
                        summary_stats["lossesByGameDuration"]["20-25Minutes"] += 1
                    
                    elif me["win"] == False and (match_data["info"]["gameDuration"]/60) <30:
                    
                        summary_stats["lossesByGameDuration"]["25-30Minutes"] += 1
                    
                    elif me["win"] == False and (match_data["info"]["gameDuration"]/60) < 35:
                                         
                        summary_stats["lossesByGameDuration"]["30-35Minutes"] += 1
                    
                    elif me["win"] == False and (match_data["info"]["gameDuration"]/60) > 35:
                    
                        summary_stats["lossesByGameDuration"]["moreThan35Minutes"] += 1

        summary_stats["csPerMinute"] = round(summary_stats["total_cs_per_minute"] / summary_stats["games"], 1) if summary_stats["games"] else 0

        top_duration, top_wins = max(
            summary_stats["winsByGameDuration"].items(),
            key=lambda item: item[1]
        )

        summary_stats["sweerSpot"] = top_duration
        summary_stats["sweerSpotWinrate"] = round(top_wins/(top_wins+summary_stats["lossesByGameDuration"][top_duration])*100)

        del summary_stats["total_cs_per_minute"]
        del summary_stats["winsByGameDuration"]
        del summary_stats["lossesByGameDuration"]
    finally:
        cursor.close()
        conn.close()

    return jsonify(summary_stats)