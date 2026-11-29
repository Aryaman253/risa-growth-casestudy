"""Convert the provided Attendee Dataset.xlsx into an untouched JSON source pack.
Rows are kept exactly as supplied (including import-retry duplicates); timestamps get the
explicit +05:30 offset described in the dataset Read-me. Usage:
  python3 -I scripts/convert_attendee.py "datasets/Attendee Dataset.xlsx" web/data/attendee_2025.json
"""
import json, sys, math, datetime as dt
import pandas as pd

SHEETS = {
    "event": "Event", "targets": "Targets", "campaigns": "Campaigns",
    "daily_marketing": "Daily Marketing", "people": "People",
    "interactions": "Interest and Engagement", "registrations": "Registrations",
    "registration_history": "Registration History", "checkins": "Check-ins",
}
DATE_ONLY = {"activity_date", "history_start", "history_end"}

def conv(col, v):
    if v is None or (isinstance(v, float) and math.isnan(v)) or v is pd.NaT:
        return None
    if isinstance(v, (pd.Timestamp, dt.datetime)):
        if col in DATE_ONLY:
            return v.strftime("%Y-%m-%d")
        return v.strftime("%Y-%m-%dT%H:%M:%S") + "+05:30"
    if hasattr(v, "item"):
        v = v.item()
    if isinstance(v, float) and v.is_integer():
        return int(v)
    return v

def main(src, out):
    x = pd.read_excel(src, sheet_name=None)
    pack = {"source_file": src.split("/")[-1], "readme": x["Read me"]["description"].tolist(), "tables": {}}
    for key, sheet in SHEETS.items():
        df = x[sheet].dropna(how="all")
        pack["tables"][key] = [{c: conv(c, r[c]) for c in df.columns} for _, r in df.iterrows()]
    pack["field_guide"] = x["Field guide"].fillna("").to_dict(orient="records")
    with open(out, "w") as f:
        json.dump(pack, f, separators=(",", ":"), ensure_ascii=False)
    print({k: len(v) for k, v in pack["tables"].items()})

if __name__ == "__main__":
    main(sys.argv[1], sys.argv[2])
