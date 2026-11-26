from flask import Blueprint, jsonify,request
import os
from dotenv import load_dotenv
import requests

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
def account_region(match_region: str) -> str:
    return "asia" if match_region == "sea" else match_region

@search_player_bp.route('/api/lookup_player', methods=['POST'])
def lookup_player():
    print("LOOKUP ROUTE HIT")
    match_count_limiter = 20
    data = request.get_json()

    server = data['selectedRegion']
    match_region = REGION_MAP[server]
    acc_region = account_region(match_region)
    game_name = data['gameName']
    tagline = data['tagline']

    accountv1_url = f"https://{acc_region}.api.riotgames.com/riot/account/v1/accounts/by-riot-id/{game_name}/{tagline}?api_key={api_key}"


    puuid_res = requests.get(accountv1_url).json()
    puuid = puuid_res["puuid"]

    matchv5_url = f"https://{match_region}.api.riotgames.com/lol/match/v5/matches/by-puuid/{puuid}/ids?start=0&count={match_count_limiter}&api_key={api_key}"

    matches = requests.get(matchv5_url).json()

    match_data = requests.get(f"https://{match_region}.api.riotgames.com/lol/match/v5/matches/{matches[0]}?api_key={api_key}").json()
    print(match_data["info"].keys())
    print(match_data["info"]["participants"][0])

    for match_id in matches:
        match_url = f"https://{match_region}.api.riotgames.com/lol/match/v5/matches/{match_id}?api_key={api_key}"
        match_data = requests.get(match_url).json()

    platform = PLATFORM_MAP[server]
    leaguev4_url = f"https://{platform}.api.riotgames.com/lol/league/v4/entries/by-puuid/{puuid}?api_key={api_key}"
    entries = requests.get(leaguev4_url).json()
    print(entries)

    
    

    return jsonify(match_region, game_name, tagline)