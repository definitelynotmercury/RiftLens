from flask import Blueprint, jsonify, request
from dotenv import load_dotenv
import os
import requests
import psycopg2
from statistics import mean
from psycopg2.extras import RealDictCursor
from statistics import mean
from datetime import datetime, timezone
from functools import lru_cache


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



@lru_cache(maxsize=1)
def get_latest_version():
    res = requests.get("https://ddragon.leagueoflegends.com/api/versions.json", timeout=10)
    return res.json()[0]

@lru_cache(maxsize=4)
def get_item_data(version):
    url = f"https://ddragon.leagueoflegends.com/cdn/{version}/data/en_US/item.json"
    res = requests.get(url, timeout=10)
    return {int(k): v for k, v in res.json()["data"].items()}

def is_completed_item(info):
    if info.get("gold", {}).get("total", 0) < 800:
        return False
    if "Boots" in info.get("tags", []):
        return True
    return not info.get("into")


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
            "kills":0,
            "deaths":0,
            "assists":0,
            "total_cs_per_minute":0,
            "winsByGameDuration": {
                "<20m":0,
                "20-25m":0,
                "25-30m":0,
                "30-35m":0,
                "35m+":0
            },
            "lossesByGameDuration": {
                "<20m":0,
                "20-25m":0,
                "25-30m":0,
                "30-35m":0,
                "35m+":0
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
                summary_stats["kills"] += me["kills"]
                summary_stats["deaths"] += me["deaths"]
                summary_stats["assists"] += me["assists"]

                if me["win"] and (match_data["info"]["gameDuration"]/60) <20:

                    summary_stats["winsByGameDuration"]["<20m"] += 1

                elif me["win"] and (match_data["info"]["gameDuration"]/60) < 25:

                    summary_stats["winsByGameDuration"]["20-25m"] += 1

                elif me["win"] and (match_data["info"]["gameDuration"]/60) < 30:

                    summary_stats["winsByGameDuration"]["25-30m"] += 1

                elif me["win"] and (match_data["info"]["gameDuration"]/60) < 35:
                     
                     summary_stats["winsByGameDuration"]["30-35m"] += 1

                elif me["win"] and (match_data["info"]["gameDuration"]/60) > 35:

                    summary_stats["winsByGameDuration"]["35m+"] += 1
                else:
                    if me["win"] == False and (match_data["info"]["gameDuration"]/60) <20:
                    
                        summary_stats["lossesByGameDuration"]["<20m"] += 1
                    
                    elif me["win"] == False and (match_data["info"]["gameDuration"]/60) <25:
                    
                        summary_stats["lossesByGameDuration"]["20-25m"] += 1
                    
                    elif me["win"] == False and (match_data["info"]["gameDuration"]/60) <30:
                    
                        summary_stats["lossesByGameDuration"]["25-30m"] += 1
                    
                    elif me["win"] == False and (match_data["info"]["gameDuration"]/60) < 35:
                                         
                        summary_stats["lossesByGameDuration"]["30-35m"] += 1
                    
                    elif me["win"] == False and (match_data["info"]["gameDuration"]/60) > 35:
                    
                        summary_stats["lossesByGameDuration"]["35m+"] += 1

        summary_stats["csPerMinute"] = round(summary_stats["total_cs_per_minute"] / summary_stats["games"], 1) if summary_stats["games"] else 0
        summary_stats["winrate"] = round(summary_stats["wins"]/summary_stats["games"]*100)

        best_bucket, best_wr, best_total = None, -1, 0
        for bucket, w in summary_stats["winsByGameDuration"].items():
            l = summary_stats["lossesByGameDuration"][bucket]
            total = w + l
            if total == 0:
                continue
            wr = w / total
            if (wr, total) > (best_wr, best_total):
                best_bucket, best_wr, best_total = bucket, wr, total
        
        summary_stats["kills"] = round(summary_stats["kills"]/summary_stats["games"],1)
        summary_stats["deaths"] = round(summary_stats["deaths"]/summary_stats["games"],1)
        summary_stats["assists"] = round(summary_stats["assists"]/summary_stats["games"],1)
        summary_stats["kda"] = round((summary_stats["kills"]+summary_stats["assists"])/summary_stats["deaths"],2)

        summary_stats["sweerSpot"] = best_bucket
        summary_stats["sweerSpotWinrate"] = round(best_wr * 100) if best_bucket else None


    finally:
        cursor.close()
        conn.close()

    return jsonify(summary_stats)


@champions_tab_bp.route('/api/champions_tab/trend/<puuid>/<champ_id>', methods=['GET'])
def get_trend(puuid,champ_id):
    try:
        conn = get_conn()
        cursor = conn.cursor()

        match_ids = get_match_ids(cursor,puuid)
        match_ids.reverse()
        id_list = [match["match_id"] for match in match_ids]

        cursor.execute("""
            SELECT match_id, raw
            FROM cached_matches
            WHERE match_id = any(%s)
            
        """,[id_list])

        cached_matches = {row["match_id"]:row["raw"] for row in cursor.fetchall()}

        trends_stat = {}
        kills = []
        deaths = []
        assists = []
        cs_per_minute = []
        game_count = 0

        for match in match_ids:
            match_data = cached_matches[match["match_id"]]

            if match_data is None:
                continue

            me = next((p for p in match_data["info"]["participants"] if p["puuid"] == puuid),None)

            if me is None:
                continue

            if match_data["info"]["gameDuration"] < 300:
                continue

            if int(champ_id) == me["championId"]:
                game_count += 1

                kills.append(me["kills"])
                deaths.append(me["deaths"])
                assists.append(me["assists"])

                trend_kda = 0

                if game_count < 5:
                    avg_kills = round(mean(kills),2)
                    avg_deaths = round(mean(deaths),2)
                    avg_assists = round(mean(assists),2)

                    trend_kda = round((avg_kills+avg_assists)/(avg_deaths or 1),2)
                else:
                    avg_kills = round(mean(kills[-5:]),2)
                    avg_deaths = round(mean(deaths[-5:]),2)
                    avg_assists = round(mean(assists[-5:]),2)
                    trend_kda = round((avg_kills+avg_assists)/(avg_deaths or 1),2)

                value = round((me["totalMinionsKilled"]+ me["neutralMinionsKilled"])/(match_data["info"]["gameDuration"]/60),1)
                cs_per_minute.append(value)

                trend_avg_cs_per_minute = 0
                if game_count < 5:
                    trend_avg_cs_per_minute = round(mean(cs_per_minute),1)
                else:
                    trend_avg_cs_per_minute = round(mean(cs_per_minute[-5:]),1)

                single_game_kda = round((me["kills"]+me["assists"])/(me["deaths"] or 1),2)
                single_game_cs_per_minute = round((me["totalMinionsKilled"]+ me["neutralMinionsKilled"])/(match_data["info"]
                ["gameDuration"]/60),1)

                date = datetime.fromtimestamp(match_data["info"]["gameStartTimestamp"] / 1000, tz=timezone.utc)
                played_at = f"{date:%b} {date.day}"


                
                trends_stat[game_count] = {
                    "gameNumber": f"G{game_count}",
                    "playedAt": played_at,
                    "trend_kda": trend_kda,
                    "averageCsPerMinute":trend_avg_cs_per_minute,
                    "thisGameKda":single_game_kda,
                    "thisGameCsPerMinute":single_game_cs_per_minute,
                    "isWin": me["win"],
                    "kills": me["kills"],
                    "deaths": me["deaths"],
                    "assists": me["assists"],
                }

        overall_kda = round((sum(kills) + sum(assists)) / (sum(deaths) or 1), 2)
        overall_cs = round(mean(cs_per_minute), 1)

        for game in trends_stat.values():
            game["overallKda"] = overall_kda
            game["overallCsPerMinute"] = overall_cs

    finally:
        cursor.close()
        conn.close()
    #return jsonify(value)
    return jsonify(list(trends_stat.values()))

@champions_tab_bp.route('/api/champions_tab/matchups/<puuid>/<champ_id>', methods=['GET'])
def get_match_ups(puuid,champ_id):
    try:
        conn = get_conn()
        cursor = conn.cursor()

        match_ids = get_match_ids(cursor, puuid)

        list_ids = [match['match_id'] for match in match_ids]

        cursor.execute("""
            SELECT match_id, raw
            FROM cached_matches
            WHERE match_id = ANY(%s)
        """,[list_ids])

        cached = {row['match_id']:row['raw'] for row in cursor.fetchall()}

        matchups = {}

        for match in match_ids:

            match_data = cached[match['match_id']]

            if match_data is None:
                continue

            me = next((p for p in match_data['info']['participants'] if p['puuid'] == puuid), None)

            if me is None:
                continue

            if match_data['info']['gameDuration'] < 300:
                continue

            my_position = me['teamPosition']
            my_team_code = me['teamId']

            if me['championId'] == int(champ_id):

                enemy = next(p for p in match_data['info']['participants'] if p['teamId'] != my_team_code and p['teamPosition'] == my_position )

                enemy_champion_id = enemy['championId']

                if enemy_champion_id not in matchups:
                    matchups[enemy_champion_id] = {
                        "championId": enemy['championId'],
                        "championName": enemy['championName'],
                        "wins":0,
                        "losses":0,
                        "games":0
                    }

                matchups[enemy_champion_id]["games"] += 1

                if me["win"]:
                    matchups[enemy_champion_id]["wins"] +=1
                else: 
                    matchups[enemy_champion_id]["losses"] +=1

        for champ in matchups.values():
            champ["winrate"] = round((matchups[champ['championId']]['wins']/matchups[champ['championId']]['games'])*100)
        result = sorted(matchups.values(), key= lambda i:i['games'], reverse=True)
    finally:
        cursor.close()
        conn.close()
    return jsonify(result)


@champions_tab_bp.route('/api/champions_tab/items/<puuid>/<champ_id>', methods=['GET'])
def get_items(puuid,champ_id):
    try:
        conn = get_conn()
        cursor = conn.cursor()

        match_ids = get_match_ids(cursor, puuid)

        list_ids = [match['match_id'] for match in match_ids]

        cursor.execute("""
            SELECT match_id, raw
            FROM cached_matches
            WHERE match_id = ANY(%s)
        """,[list_ids])

        cached = {row['match_id']:row['raw'] for row in cursor.fetchall()}

        items = {}

        for match in match_ids:

            match_data = cached[match['match_id']]

            if match_data is None:
                continue

            me = next((p for p in match_data['info']['participants'] if p['puuid'] == puuid), None)

            if me is None:
                continue

            if match_data['info']['gameDuration'] < 300:
                continue
            
            if me['championId'] == int(champ_id):
                owned = {me[f"item{slot}"] for slot in range(6) if me.get(f"item{slot}")}

                for item_code in owned:
                    if item_code not in items:
                        items[item_code] = {
                        "itemCode": item_code,
                        "games":0,
                        "wins":0
                        }
                    
                    items[item_code]["games"] += 1
                    if me['win']:
                        items[item_code]["wins"] += 1

        MIN_ITEM_GAMES = 3
        item_data = get_item_data(get_latest_version())
        items = {code: v for code, v in items.items() if 
                v["games"] >= MIN_ITEM_GAMES and
                is_completed_item(item_data.get(code, {}))
                }

        for item in items.values():
            item["winrate"] = round((item["wins"] / item["games"]) * 100)
            item["itemName"] = item_data.get(item["itemCode"], {}).get("name", f"Item {item['itemCode']}")

        result = sorted(items.values(), key= lambda i:i['games'], reverse=True)
    finally:
            cursor.close()
            conn.close()

    return jsonify(result)

@champions_tab_bp.route('/api/champions_tab/game_duration/<puuid>/<champ_id>', methods=['GET'])
def get_game_duration(puuid,champ_id):
    try:
        conn = get_conn()
        cursor = conn.cursor()

        match_ids = get_match_ids(cursor, puuid)

        list_ids = [match['match_id'] for match in match_ids]

        cursor.execute("""
            SELECT match_id, raw
            FROM cached_matches
            WHERE match_id = ANY(%s)
        """,[list_ids])

        cached = {row['match_id']:row['raw'] for row in cursor.fetchall()}

        game_duration = {}
        BUCKETS = {
            "<20m": 20,
            "20-25m": 25,
            "25-30m": 30,
            "30-35m": 35,
            "35m+": 999,  # catch-all cap
        }
        for match in match_ids:

            match_data = cached[match['match_id']]

            if match_data is None:
                continue

            me = next((p for p in match_data['info']['participants'] if p['puuid'] == puuid), None)

            if me is None:
                continue

            if match_data['info']['gameDuration'] < 300:
                continue

            if me['championId'] == int(champ_id):

                for game_dur,game_dur_val in BUCKETS.items():

                    if game_dur not in game_duration:
                        game_duration[game_dur] = {
                            "gameDuration":game_dur,
                            "games":0,
                            "wins":0
                        }

                    if match_data['info']['gameDuration']/60 < game_dur_val:
                        game_duration[game_dur]['games'] += 1

                        if me['win']:
                            game_duration[game_dur]['wins'] += 1

                        break

        for game_dur in game_duration.values():
            game_dur['winrate'] = round((game_dur['wins']/(game_dur['games'] or 1))*100)
                    
    finally:
                cursor.close()
                conn.close()

    return jsonify(list(game_duration.values()))