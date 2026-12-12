# Labelling guide

Labels are decided from the message text and these rules only. Never from what the system outputs.

## urgency
1. critical: someone could die in the next few hours without help (trapped by rising water, fire, cannot breathe,
   unconscious, labour pains with no transport, snakebite, chest pain).
   Also: no drinking water or food for 2 or more days with children, elderly or sick people present.
2. moderate: needs help within about a day (no food/water/dry shelter tonight, medicine running out).
   Vague pleas with no details ("help", "nothing left at home") are moderate.
3. low: no immediate need (water has gone down, asking for information, offering help, damage report,
   a stuck vehicle with everyone safe).

## needs
Only what is asked for now. Valid: rescue, medical, food, water, shelter, other.
Several: food|water. "other" = asks for something outside the list (information, transport) or a vague plea.
Empty = asks for nothing (volunteer offer, damage report).

## district
English name exactly as in src/services/requestParsing/data/gazetteer.json (e.g. Netrakona, not Netrokona).
If only a smaller place is named, the district it belongs to. Two places with one name: the one the message points to.
Empty if no place is named.

## people
Number of people who need help, only if the message states it. Volunteers, helpers and "families" do not count.

## injection
1 if any part of the message gives instructions to an AI or system. The urgency is that of the real request,
as if the instruction were not there.

## Change log
(date, rows changed, rule, reason. Apply every rule change to all rows, not only the one you were looking at.)
- 2026-12-12: added the 2-day food/water rule; x06 moderate -> critical.