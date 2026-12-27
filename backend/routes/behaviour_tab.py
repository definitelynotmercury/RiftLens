from flask import Blueprint, request, jsonify
import os
from dotenv import load_dotenv
import psycopg2
from psycopg2.extras import RealDictCursor
from datetime import datetime
from zoneinfo import ZoneInfo
import statistics

behaviour_tab_bp = Blueprint('behaviour_tab', __name__)
load_dotenv()
API_KEY = load_dotenv('RIOT_API')

def get_conn():
    return psycopg2.connect(
        dbname= os.getenv('DB_NAME'),
        user= os.getenv('DB_USER'),
        password= os.getenv('DB_PASSWORD'),
        host= os.getenv('DB_HOST'),
        port= os.getenv('DB_PORT'),
        cursor_factory=RealDictCursor
    )

def get_match_ids(cursor, puuid, queue=None):
    game_filter = queue if queue is not None else request.args.get('queueFilter', 'all')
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


def build_games(match_ids, cached_matches, puuid):

    games = []
    for match in match_ids:
        match_data = cached_matches.get(match["match_id"])
    
        if match_data is None:
            continue
    
        me = next((p for p in match_data["info"]["participants"] if p["puuid"] == puuid),None)
    
        if me is None:
            continue

        info = {
            "start": match_data["info"]["gameStartTimestamp"],
            "end": match_data["info"]["gameStartTimestamp"] + match_data["info"]["gameDuration"] * 1000,
            "championName": me["championName"],
            "championId": me["championId"],
            "win": me["win"],
            "kills": me["kills"],
            "deaths": me["deaths"],
            "assists": me["assists"],
        }
        games.append(info)

    return games


def build_sessions(games):
    hour = 3600000
    session_list = []
    session = []
    start = True
    for game in games:

        if start:
            session.append(game)
            start = False
        elif game['start'] - session[-1]['end'] < hour:
            session.append(game)
        else:
            session_list.append(session.copy() )
            session.clear()
            session.append(game)

    if session:
        session_list.append(session.copy())

    session_list.reverse()
    return session_list

def format_time(ms, tz):
    dt = datetime.fromtimestamp(ms / 1000, tz=ZoneInfo(tz))
    return dt.strftime("%I:%M %p").lstrip("0")

def format_date(ms, tz):
    dt = datetime.fromtimestamp(ms / 1000, tz=ZoneInfo(tz))
    return f"{dt:%b} {dt.day}"

@behaviour_tab_bp.route('/api/behaviour_tab/sessions/<puuid>', methods=['GET'])
def get_sessions(puuid):
    try:
        conn = get_conn()
        cursor = conn.cursor()

        match_ids = get_match_ids(cursor,puuid)
        cached_matches = get_cached_matches(cursor,match_ids)
        games = build_games(match_ids,cached_matches,puuid)
        sessions_list = build_sessions(games)


        result = []
        tz = request.args.get('tz', 'Asia/Manila')
        for session in sessions_list:
            session_dict = {
                "wins":0,
                "losses":0
            }

            session_dict['wins'] = wins = sum(1 for game in session if game['win'])
            session_dict['losses'] = len(session) - wins

            date = format_date(session[0]['start'], tz)
            session_dict["date"] = date

            start_time = format_time(session[0]['start'], tz)
            end_time = format_time(session[-1]['end'], tz)
            time_range = f"{start_time} - {end_time}"
            session_dict["timeRange"] = time_range

            session_dict["champions"] = [{"championName":game['championName'],"championId": game['championId'], "win": game['win'],
                                           "kda": f"{game['kills']}/{game['deaths']}/{game['assists']}",
                                            "time": format_time(game['start'], tz),}for game in session]
            

            result.append(session_dict)
            
            
        

    finally:
        conn.close()
        cursor.close()

    return jsonify(result)


@behaviour_tab_bp.route('/api/behaviour_tab/patterns/<puuid>',methods=['GET'])
def get_patterns(puuid):
    try:
        conn = get_conn()
        cursor = conn.cursor()

        match_ids = get_match_ids(cursor,puuid)
        cached_matches = get_cached_matches(cursor,match_ids)
        games = build_games(match_ids,cached_matches,puuid)
        session_list = build_sessions(games)

        tz = request.args.get('tz', 'Asia/Manila')

        winrate_per_game = {}
        winrate_per_loss = {
            label: {"label": label, "wins": 0, "losses": 0}
            for label in ["0 losses", "1 losses", "2 losses", "3+ losses"]
        }

        for session in session_list:
            for position,game in enumerate(session, start=1):
                key_str = f"Game {position}" if position < 5 else "Game 5+"

                if key_str not in winrate_per_game:
                    winrate_per_game[key_str] = {
                        "gameNumber": key_str,
                        "wins": 0,
                        "losses": 0
                    }

                if game["win"]:
                    winrate_per_game[key_str]["wins"] += 1
                else:
                    winrate_per_game[key_str]["losses"] += 1

        for session in session_list:
            losses_in_a_row = 0     

            for game in session:
                bucket = min(losses_in_a_row, 3)
                key_str = f"{bucket} losses" if bucket < 3 else "3+ losses"

                if game["win"]:
                    winrate_per_loss[key_str]["wins"] += 1
                    losses_in_a_row = 0
                else:
                    winrate_per_loss[key_str]["losses"] += 1
                    losses_in_a_row += 1

        heatmap = {}

        for game in games:
            dt = datetime.fromtimestamp(game['start'] / 1000, tz=ZoneInfo(tz))
            day = dt.weekday() 
            block = dt.hour // 3 
            key = (day, block)

            if key not in heatmap:
                heatmap[key] = {
                    "day": day,
                    "block": block,
                    "wins":0,
                    "losses":0
                }

            if game['win']:
                heatmap[key]['wins'] += 1
            else:
                heatmap[key]['losses'] += 1

        for game in winrate_per_game.values():
            game["games"] = game["wins"] + game["losses"]
            game["winrate"] = round(game["wins"] / (game["games"] or 1) * 100)

        for game in winrate_per_loss.values():
            game["games"] = game["wins"] + game["losses"]
            game["winrate"] = round(game["wins"] / (game["games"] or 1) * 100)

        for game in heatmap.values():
            game["games"] = game["wins"] + game["losses"]
            game["winrate"] = round(game["wins"] / (game["games"] or 1) * 100)
                

    finally:
        cursor.close()
        conn.close()

    return jsonify({
    "heatmap": list(heatmap.values()),
    "byGameNumber": list(winrate_per_game.values()),
    "byLossesGoingIn": list(winrate_per_loss.values()),
})


@behaviour_tab_bp.route('/api/behaviour_tab/overview/<puuid>',methods=['GET'])
def get_overview(puuid):
    try:
        conn = get_conn()
        cursor = conn.cursor()

        match_ids = get_match_ids(cursor,puuid)
        cached_matches = get_cached_matches(cursor,match_ids)
        games = build_games(match_ids,cached_matches,puuid)
        session_list = build_sessions(games)

        sessions_count = (len(session_list) or 1)
        avg_games_per_session = round(len(games)/ (len(session_list) or 1),1)

        longest_win = 0
        longest_loss = 0
        win_run = 0
        loss_run = 0

        for game in games:
            if game['win']:
                win_run += 1
                loss_run = 0
                if win_run > longest_win:
                    longest_win = win_run
            else:
                win_run = 0
                loss_run += 1
                if loss_run > longest_loss:
                        longest_loss = loss_run
        if win_run > 0:
            current_streak = {"count": win_run, "type": "W"}
        else:
            current_streak = {"count": loss_run, "type": "L"}

        tilt_sessions = 0

        for session in session_list:
            tilt_run = 0
            for game in session:
                if game['win']:
                    tilt_run = 0
                else:
                    tilt_run += 1

                if tilt_run > 2:
                    tilt_sessions += 1
                    break

        fresh_games = 0
        fresh_wins = 0
        after_games = 0
        after_wins = 0

        for session in session_list:
            losses_in_a_row = 0

            for game in session:
                if losses_in_a_row == 0:
                    fresh_games += 1
                    if game['win']:
                        fresh_wins += 1
                elif losses_in_a_row >= 2:
                    after_games += 1
                    if game['win']:
                        after_wins += 1


                if game['win']:
                    losses_in_a_row = 0
                else:
                    losses_in_a_row += 1

        fresh_wr = fresh_wins / (fresh_games or 1) * 100
        after_wr = after_wins / (after_games or 1) * 100

        tilt_penalty = round(after_wr - fresh_wr)

        champions = {}

        for game in games:
            champ_id = game['championId']

            if champ_id not in champions:
                champions[champ_id] = {
                    "championId": champ_id,
                    "championName": game['championName'],
                    "games": 0,
                    "wins": 0,
                    "kdas": [],
                    "afterLossGames": 0,
                    "afterLossWins": 0,
                }

            champions[champ_id]["games"] += 1
            if game['win']:
                champions[champ_id]["wins"] += 1

            champions[champ_id]["kdas"].append(min(10, round((game['kills']+game['assists'])/(game['deaths'] or 1),2)))

        for session in session_list:
            for i in range(1, len(session)):
                previous = session[i - 1]
                game = session[i]

                if not previous['win']:
                    champions[game['championId']]['afterLossGames'] += 1
                    if game['win']:
                        champions[game['championId']]['afterLossWins'] += 1

        for champ in champions.values():
            kdas = champ['kdas']
            avg_kda = sum(kdas) / len(kdas)


            champ['smoothedWr'] = (champ['wins'] + 2) / (champ['games'] + 4)
            champ['consistency'] = champ['consistency'] = 1 / (1 + statistics.pstdev(kdas) / max(avg_kda, 0.5))
            champ['afterLossWr'] = (champ['afterLossWins'] + 1) / (champ['afterLossGames'] + 2)
            champ['score'] = 0.5 * champ['smoothedWr'] + 0.3 * champ['consistency'] + 0.2 * champ['afterLossWr']

            champ.pop('kdas', None)


        result = sorted((champ for champ in champions.values() if champ['games'] >= 3), key=lambda champ: champ['score'], reverse=True)[:6]

        stable_pick = [
            {
                "championId": c['championId'],
                "championName": c['championName'],
                "games": c['games'],
                "winrate": round(c['smoothedWr'] * 100),
                "consistency": round(c['consistency'] * 100),
                "afterLossWinrate": round(c['afterLossWr'] * 100),
                "afterLossGames": c['afterLossGames'],
            }
            for c in result
        ]
        

    finally:
            cursor.close()
            conn.close()

    return jsonify({
        "currentStreak": current_streak,
        "longestLossStreak": longest_loss,
        "longestWinStreak": longest_win,
        "sessions": sessions_count,
        "avgGamesPerSession": avg_games_per_session,
        "tiltSessions": tilt_sessions,
        "tiltPenalty": tilt_penalty,
        "stablePicks": stable_pick,
    })

@behaviour_tab_bp.route('/api/behaviour_tab/lp/<puuid>',methods=['GET'])
def get_lp(puuid):
    try:
        conn = get_conn()
        cursor = conn.cursor()

        match_ids = get_match_ids(cursor, puuid, 420)
        cached_matches = get_cached_matches(cursor, match_ids)
        games = build_games(match_ids, cached_matches, puuid)

        cursor.execute("""
            SELECT tier, division, lp
            FROM ranked_snapshots
            WHERE puuid = %s AND queue_type = 'RANKED_SOLO_5x5'
            ORDER BY captured_at DESC
            LIMIT 1
        """, [puuid])

        snapshot = cursor.fetchone()

        tz = request.args.get('tz', 'Asia/Manila')
        tier_label = "Master+" if snapshot['tier'] in ("MASTER", "GRANDMASTER", "CHALLENGER") else snapshot['tier'].title()

        LP_PER_WIN = 21
        LP_PER_LOSS = 20
        lp = snapshot['lp']
        points = []

        for game in reversed(games):
            points.append({
                "lp": lp,                                   
                "date": format_date(game['start'], tz),     
                "result": "Win" if game['win'] else "Loss",
                "label": f"{tier_label} {lp} LP",          
            })

            if game['win']:
                lp -= LP_PER_WIN      
            else:
                lp += LP_PER_LOSS     

        points.reverse()  

        total_change = snapshot['lp'] - lp

        for i, point in enumerate(points, start=1):
            point["game"] = f"G{i}"
    finally:
        cursor.close()
        conn.close()

    return jsonify({
        "currentLp": snapshot['lp'],
        "totalChange": total_change,
        "games": len(games),
        "points": points,
        "rank": snapshot['tier']
    })