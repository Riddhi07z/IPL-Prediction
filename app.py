"""IPL Winning Team Predictor — Flask application."""
import logging
import os
import pickle

import pandas as pd
from flask import Flask, jsonify, render_template, request

app = Flask(__name__)
app.logger.setLevel(logging.INFO)

MODEL_PATH = os.path.join(os.path.dirname(__file__), "pipe.pkl")
with open(MODEL_PATH, "rb") as model_file:
    pipe = pickle.load(model_file)
app.logger.info("IPL prediction model loaded.")

TEAMS = [
    "Chennai Super Kings", "Deccan Chargers", "Delhi Capitals", "Delhi Daredevils",
    "Kings XI Punjab", "Kolkata Knight Riders", "Mumbai Indians", "Rajasthan Royals",
    "Royal Challengers Bangalore", "Sunrisers Hyderabad",
]
CITIES = [
    "Abu Dhabi", "Ahmedabad", "Bangalore", "Bengaluru", "Bloemfontein", "Cape Town",
    "Centurion", "Chandigarh", "Chennai", "Cuttack", "Delhi", "Dharamsala", "Durban",
    "East London", "Hyderabad", "Indore", "Jaipur", "Johannesburg", "Kimberley",
    "Kolkata", "Mohali", "Mumbai", "Nagpur", "Port Elizabeth", "Pune", "Raipur",
    "Ranchi", "Sharjah", "Visakhapatnam",
]


def parse_cricket_overs(value):
    """Parse cricket notation such as 13.2 as 13 overs and 2 balls."""
    text = str(value).strip()
    if "." in text:
        whole_text, balls_text = text.split(".", 1)
        if not whole_text.isdigit() or len(balls_text) != 1 or not balls_text.isdigit():
            raise ValueError("Overs must use cricket notation, e.g. 13.2 (13 overs, 2 balls).")
        completed_overs, balls_in_over = int(whole_text), int(balls_text)
    else:
        if not text.isdigit():
            raise ValueError("Overs must be a whole number or cricket notation such as 13.2.")
        completed_overs, balls_in_over = int(text), 0
    if balls_in_over > 5 or completed_overs > 20 or (completed_overs == 20 and balls_in_over > 0):
        raise ValueError("Overs must be between 0.0 and 20.0; the ball part must be 0–5.")
    return completed_overs * 6 + balls_in_over


def required_integer(data, key, label):
    value = str(data.get(key, "")).strip()
    if not value or not value.isdigit():
        raise ValueError(f"{label} must be a whole number.")
    return int(value)


@app.get("/")
def index():
    return render_template("index.html", teams=TEAMS, cities=CITIES)


@app.get("/health")
def health():
    return jsonify({"status": "ok", "model_loaded": pipe is not None})


@app.post("/predict")
def predict():
    try:
        data = request.get_json(silent=True) or {}
        batting_team = str(data.get("batting_team", "")).strip()
        bowling_team = str(data.get("bowling_team", "")).strip()
        city = str(data.get("city", "")).strip()
        target = required_integer(data, "target", "Target score")
        current_score = required_integer(data, "current_score", "Current score")
        wickets_fallen = required_integer(data, "wickets_fallen", "Wickets fallen")
        balls_completed = parse_cricket_overs(data.get("overs_completed", ""))

        if batting_team not in TEAMS or bowling_team not in TEAMS:
            return jsonify({"error": "Please select valid batting and bowling teams."}), 400
        if batting_team == bowling_team:
            return jsonify({"error": "Batting and bowling teams cannot be the same."}), 400
        if city not in CITIES:
            return jsonify({"error": "Please select a valid host city."}), 400
        if not 1 <= target <= 400:
            return jsonify({"error": "Target score must be between 1 and 400."}), 400
        if not 0 <= current_score <= target:
            return jsonify({"error": "Current score must be between 0 and the target."}), 400
        if not 0 <= wickets_fallen <= 10:
            return jsonify({"error": "Wickets fallen must be between 0 and 10."}), 400

        runs_left = target - current_score
        balls_left = 120 - balls_completed
        completed_overs_decimal = balls_completed / 6
        crr = current_score / completed_overs_decimal if completed_overs_decimal > 0 else 0.0
        rrr = runs_left / (balls_left / 6) if balls_left > 0 else 0.0
        wickets = 10 - wickets_fallen

        model_input = pd.DataFrame([{
            "batting_team": batting_team,
            "bowling_team": bowling_team,
            "city": city,
            "runs_left": runs_left,
            "balls_left": balls_left,
            "wickets": wickets,
            "total_runs_x": target,
            "crr": round(crr, 4),
            "rrr": round(rrr, 4),
        }])
        probabilities = pipe.predict_proba(model_input)[0]
        batting_win_prob = round(float(probabilities[1]) * 100, 2)
        bowling_win_prob = round(float(probabilities[0]) * 100, 2)
        return jsonify({
            "batting_team": batting_team,
            "bowling_team": bowling_team,
            "batting_win_prob": batting_win_prob,
            "bowling_win_prob": bowling_win_prob,
            "runs_left": runs_left,
            "balls_left": balls_left,
            "crr": round(crr, 2),
            "rrr": round(rrr, 2),
        })
    except ValueError as exc:
        return jsonify({"error": str(exc)}), 400
    except Exception:
        app.logger.exception("Prediction failed")
        return jsonify({"error": "Prediction failed. Please check the match details and try again."}), 500


if __name__ == "__main__":
    app.run(host="127.0.0.1", port=int(os.environ.get("PORT", "5000")), debug=False)
