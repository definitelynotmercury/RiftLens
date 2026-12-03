from flask import Flask, jsonify
from flask_cors import CORS
from routes.search_player import search_player_bp
from routes.overview import overview_bp

app = Flask(__name__)
CORS(app, resources={r"/api/*": {"origins": "*", "methods":["GET","POST","PUT","DELETE","OPTIONS"]}})

app.register_blueprint(search_player_bp)
app.register_blueprint(overview_bp)

if __name__ == "__main__":
    app.run(debug=True)