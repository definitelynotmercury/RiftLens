from flask import Flask, jsonify
from flask_cors import CORS
from routes.search_player import search_player_bp
from routes.overview_tab import overview_tab_bp
from routes.champions_tab import champions_tab_bp
from routes.behaviour_tab import behaviour_tab_bp
from routes.match_history_tab import match_history_tab_bp
app = Flask(__name__)
CORS(app, resources={r"/api/*": {"origins": "*", "methods":["GET","POST","PUT","DELETE","OPTIONS"]}})

app.register_blueprint(search_player_bp)
app.register_blueprint(overview_tab_bp)
app.register_blueprint(champions_tab_bp)
app.register_blueprint(behaviour_tab_bp)
app.register_blueprint(match_history_tab_bp)
if __name__ == "__main__":
    app.run(debug=True)