"""
Reads the shop's Excel product list and classifies every priced row (category, part group, brand, bike make it fits,
size, measurements), then picks the FEATURED products. Used by build_seed.py.
Excel columns: A = product name, C = stock, H = selling price (cost price in column I is never used).
"""
import re, os, collections
import openpyxl

HERE = os.path.dirname(os.path.abspath(__file__))
XLSX = os.path.join(HERE, "Borgs-Motors-Partial-Product-List.xlsx")

TYPOS = {
    "meror": "Mirror", "maffler": "Muffler", "mafler": "Muffler", "exhoust": "Exhaust", "exhouse": "Exhaust",
    "trottle": "Throttle", "spracket": "Sprocket", "alloi": "Alloy", "selver": "Silver", "titenium": "Titanium",
    "mutol": "Motul", "chell": "Shell", "michiline": "Michelin", "izume": "Izumi", "carburator": "Carburetor",
    "reservior": "Reservoir", "flued": "Fluid", "flue": "Fluid", "silant": "Sealant", "hend": "Hand", "sstell": "Steel",
    "ssteel": "Stainless", "sstel": "Stainless", "stailess": "Stainless", "stainles": "Stainless", "protapper": "Taper",
    "whieel": "Wheel", "extansion": "Extension", "arangement": "Arrangement", "couling": "Cowling", "accesory": "Accessory",
    "tubbers": "Rubbers", "tubber": "Rubber", "caution": "Cushion", "battle": "Bottle", "tore": "Tire", "scrow": "Screw",
    "metter": "Meter", "galvanize": "Galvanized", "plastick": "Plastic", "lack": "Lock", "kase": "Case",
    "transparenr": "Transparent", "loward": "Lowered", "tial": "Trail", "handlle": "Handle", "hingers": "Hinges",
    "spairal": "Spiral", "sparial": "Spiral", "pannel": "Panel", "refil": "Refill", "sengir": "Singer",
}
UPPER = {"xrm","tmx","ct","adv","led","cvt","tl","tt","klx","pcx","ss","xr","crf","cb","fz","dy","gy","mtr","fi","dot","atf",
         "sae","vs1","oko","khc","jrp","okm","rcb","fmp","trd","tlc","pvc","stx","nmax","mdl","trg","ytx","gd","rs","kmn","tys","mrt",
         "eedu","okkrx","dbs","arp","kfc","gpr","wd","mp","abs","usb"}

def clean_name(raw):
    s = re.sub(r"\s+", " ", str(raw)).strip(" -")
    words = []
    for w in s.split(" "):
        key = re.sub(r"[^a-z]", "", w.lower())
        if key in TYPOS and w.lower().strip("(),") == key:
            w = TYPOS[key]
        else:
            m = re.match(r"^([A-Za-z]+)(.*)$", w)
            if m and m.group(1).lower() in UPPER: w = m.group(1).upper() + m.group(2)
            elif w.isupper() and len(w) > 3 and not re.search(r"\d", w): w = w.capitalize()
            elif w.islower() or (w[:1].islower()): w = w[:1].upper() + w[1:]
        words.append(w)
    return re.sub(r"\s+", " ", " ".join(words)).strip()

PRODUCT_BRANDS = [
    (r"\bcobra\b", "Cobra"), (r"\bbeast\b", "Beast"), (r"\bshifa\b", "Shifa"), (r"michi?l[ie]ne|michelin", "Michelin"),
    (r"\bmaxxis\b", "Maxxis"), (r"dura ?max", "Dura Max"), (r"\braptor\b", "Raptor"), (r"\bizum[ie]\b", "Izumi"),
    (r"\bviper\b", "Viper"), (r"speed power", "Speed Power"), (r"\bmototrek\b", "Mototrek"),
    (r"\bpetron\b", "Petron"), (r"\bhavoline\b", "Havoline"), (r"\bcaltex\b", "Caltex"), (r"\bcastrol\b|\bcasrtol\b", "Castrol"),
    (r"\bmotul\b|\bmutol\b", "Motul"), (r"\bchell\b|\bshell\b", "Shell"), (r"\beneos\b", "Eneos"), (r"top ?1\b", "Top 1"),
    (r"\bvolga\b", "Volga"), (r"\bvalvoline\b", "Valvoline"), (r"\bzic\b", "ZIC"), (r"\btotal\b", "Total"),
    (r"\byamalube\b", "Yamaha"), (r"\becstar\b", "Suzuki"), (r"\bwurth\b", "Wurth"), (r"\blucas\b", "Lucas"),
    (r"\bwd ?40\b", "WD-40"), (r"turtle wax", "Turtle Wax"), (r"\bnational\b", "National"), (r"\bmototrik\b", "Mototrik"),
    (r"\btakasago\b", "Takasago"), (r"\byaguso\b", "Yaguso"), (r"\bgibeon\b", "Gibeon"), (r"\bsunben\b", "Sunben"),
    (r"\bkoyo\b", "Koyo"), (r"\boko\b", "OKO"), (r"\bfmp\b", "FMP"), (r"war ?horse", "War Horse"),
    (r"\bjrp\b", "JRP"), (r"\bokm\b", "OKM"), (r"\brcb\b", "RCB"), (r"\bglowbal\b", "Glowbal"), (r"\bkobe\b", "Kobe"),
]
N = r"(?![a-z])"   # model names are often glued to numbers (Raider150, XRM125), so no \b at the end
MODEL_MAKES = [
    (r"\b(xrm|wave|click|beat|tmx|cb ?1\d\d|crf|xr ?200|xr ?150|adv|pcx|airblade|supremo)" + N, "Honda"),
    (r"\b(mio|nmax|aerox|sniper|vega|xtz|fz ?16|vano)" + N, "Yamaha"),
    (r"\b(raider|smash|skydrive|burgman|gixxer|gd ?110|skygo)" + N, "Suzuki"),
    (r"\b(klx|barako)" + N, "Kawasaki"), (r"\b(ct ?100|rouser)" + N, "Bajaj"), (r"\brusi" + N, "Rusi"),
]

def find_brand(name):
    """returns (product brand or 'Generic', is_real_brand, bike make it fits or None)"""
    low = name.lower(); fits = None
    for rx, b in MODEL_MAKES:
        if re.search(rx, low): fits = b; break
    for rx, b in PRODUCT_BRANDS:
        if re.search(rx, low): return b, True, fits if b not in ("Yamaha", "Suzuki") else None
    return "Generic", False, fits

def tire_size(low):
    m = re.search(r"(\d\.\d{2})\s*/\s*(\d{2})\s*x\s*(\d{2})", low)
    if m: return f"{m.group(1)}/{m.group(2)}-{m.group(3)}", int(m.group(3))
    m = re.search(r"(\d{2,3})\s*x\s*(\d{2,3})\s*/\s*(\d{2})", low)                        # 110X90/17 -> 110/90-17
    if not m: m = re.search(r"(\d{2,3})\s*/\s*(\d{2,3})\s*x\s*(\d{2})", low)              # 70/90x19  -> 70/90-19
    if m:
        w, a, r = int(m.group(1)), int(m.group(2)), int(m.group(3))
        if w > 250: w = int(str(w)[:2])                                                   # typo like 808/80x14
        return f"{w}/{a}-{r}", r
    m = re.search(r"(\d)\.(\d{2})\s*x\s*(\d{2})\b", low)                                  # 4.10X18
    if m and 10 <= int(m.group(3)) <= 21: return f"{m.group(1)}.{m.group(2)}-{m.group(3)}", int(m.group(3))
    m = re.search(r"\b(\d)(\d{2})\s*x\s*(\d{2})\b", low)                                  # 250x17 -> 2.50-17
    if m and 10 <= int(m.group(3)) <= 21: return f"{m.group(1)}.{m.group(2)}-{m.group(3)}", int(m.group(3))
    return None, None

def extract(group, name):
    low = name.lower(); size = meas = None
    if group == "Tires":
        size, rim = tire_size(low)
        parts = []
        if re.search(r"\btl\b", low): parts.append("Tubeless (TL)")
        elif re.search(r"\btt\b", low): parts.append("Tube type (TT)")
        if re.search(r"dual sport|trail|lug", low): parts.append("Trail / dual sport" if "dual" in low or "trail" in low else "Lug")
        if rim: parts.append(f"Rim {rim} in")
        meas = " | ".join(parts) or None
    elif group == "Rims":
        m = re.search(r"(\d(?:[.,]\d)?)\s*x\s*(\d{2})", low)
        if m:
            w = m.group(1).replace(",", "."); size = f"{w} x {m.group(2)}"
            meas = f"Width {w} in | Diameter {m.group(2)} in"
        mat = [t for t in ("alloy", "chrome steel", "steel", "titanium") if t in low]
        if mat: meas = (meas + " | " if meas else "") + mat[0].title()
    elif group == "Spokes":
        m = re.search(r"(\d{1,2})\s*x\s*(\d{2,3})", low)
        if m: size = f"{m.group(1)} x {m.group(2)}"; meas = f"Gauge {m.group(1)} | Length {m.group(2)} mm"
    elif group in ("Engine Oil", "Gear & Fork Oil", "Coolant", "Brake Fluid", "Grease & Lubricants", "Cleaners & Care"):
        v = re.search(r"(\d+(?:\.\d+)?)\s*(ml|l)\b", low) or re.search(r"(\d+(?:\.\d+)?)\s*(kg)\b", low)
        if v: size = f"{v.group(1)} {'L' if v.group(2) == 'l' else v.group(2)}"
        elif re.search(r"\b0\.5\b", low): size = "0.5 L"
        visc = re.search(r"\b(\d{1,2})\s*w\s*/?\s*(\d{2})\b", low)
        if visc: meas = f"Viscosity {visc.group(1)}W-{visc.group(2)}"
        elif "synthetic" in low: meas = "Synthetic" if "semi" not in low else "Semi-synthetic"
    else:
        tok = re.findall(r"(\d+(?:\.\d+)?)\s*(mm|cm|ml|kg)\b", low)
        if tok: meas = " | ".join(f"{a} {b}" for a, b in tok[:2])
        s = re.search(r"#\s?(\d{3})", name) if group == "Chain & Sprocket" else re.search(r"\b(\d{1,2})\s*x\s*(\d{1,3})\b", low)
        if s and not tok: meas = "Chain no. " + s.group(1) if group == "Chain & Sprocket" else "Size " + " x ".join(s.groups())
        if re.search(r"\b(long|short|small|big|medium|wide)\b", low):
            size = re.search(r"\b(long|short|small|big|medium|wide)\b", low).group(1).title()
    return size, meas

RULES = [
    ("Tools & Garage", "Tools", r"wrench|plier|cutter|screw ?driver|scrow driver|puller|filter gua?ge|hex allen|tool box|air pump|volt meter|chain tension"),
    ("Wheels & Tires", "Tires", r"^(tire|tore)\s(?!valve|sealant|silant|hugger)|\btire\b.*\d|\d.*\btire\b(?!.*(valve|sealant|silant))"),
    ("Wheels & Tires", "Rims", r"^rim\s?\d|^rim\s\d|^rime set|^rim "),
    ("Wheels & Tires", "Spokes", r"^spoke"),
    ("Wheels & Tires", "Valves & Accessories", r"tire valve|valve tire|tire seal|tire silant|tire hugger|rim belt"),
    ("Oils & Fluids", "Brake Fluid", r"brake flu|brake flued|brake fluid"),
    ("Oils & Fluids", "Coolant", r"^coolant"),
    ("Oils & Fluids", "Gear & Fork Oil", r"oil gear|oil fork|oil sai ?\d|oil sael|\batf\b|gear oil"),
    ("Oils & Fluids", "Grease & Lubricants", r"grea[sc]e|chain lube|wd ?40|penetrating|^2t|vs1|oil singer|oil sengir"),
    ("Oils & Fluids", "Cleaners & Care", r"cleaner|wax|polish|remover|pylox|silant|magic gatas|techron|back to black|tire black|print remover|contac|protector krx|sealant|deodorant"),
    ("Oils & Fluids", "Engine Oil", r"^oil (?!filter)|engine oil"),
    ("Electrical & Lights", "Signal Lights", r"signal light|clearing light"),
    ("Electrical & Lights", "Back Lights", r"tail light|brake light"),
    ("Electrical & Lights", "Front Lights", r"^head ?light (?!cowling|couling)|bulb head|head light assy|mdl led|bracket mdl|^led rectangle"),
    ("Electrical & Lights", "Bulbs", r"^bulb|^led single|dom light"),
    ("Electrical & Lights", "Spark Plugs", r"spark plug(?! wrench)"),
    ("Brakes", "Brake Parts", r"caliper|brake pedal|brake lever|brake clutch|brake hose|brake rod|^big disc|^disc big|reservoir (brake|brembo|flued)|^reservoir flued"),
    ("Exhaust", "Exhaust & Muffler", r"exha|elbow|muffler|maffler|mafler|exhoust"),
    ("Mirrors", "Side Mirrors", r"mirror|meror|blind spot"),
    ("Handlebar & Controls", "Handlebars & Grips", r"handle ?bar|handlle|\bgrip\b|fat bar|bar end|hand guard|hend guard|lever|knee tap|protaper|throttle|trottle"),
    ("Body & Frame", "Seats & Covers", r"^seat|seat cover"),
    ("Body & Frame", "Top Box & Brackets", r"top ?ba?x|top box|bracket"),
    ("Body & Frame", "Fenders & Panels", r"fender|side cover|side panel|panel|cowling|couling|wind shield|matting|step board|step grille|foot ?board|cover rear|batok|radiator cover|tire hugger|wing"),
    ("Body & Frame", "Stands & Foot Rests", r"center stand|side stand|foot ?rest|cross bar|slider foot"),
    ("Body & Frame", "Suspension & Swing Arm", r"swing arm|shock|telescop|monosh|fork"),
    ("Hardware", "Bolts & Fasteners", r"bolt|screw|scrow|cupping|rubber tie|cable tie|push lock|clump|clamp|\bnut\b|l bracket"),
    ("Engine & Drive", "Chain & Sprocket", r"chain|sprocket|spracket"),
    ("Engine & Drive", "Cables", r"^cable (speed|throttle|thrhottle|clutch|brake)|clutch cable"),
    ("Engine & Drive", "Carburetor & Filters", r"carb|air ?(filter|cleaner)|oil filter|fuel filter|velocity|repair kit|mashroom|breather|filter"),
    ("Engine & Drive", "CVT & Drive", r"cvt|torque drive|blower|kickstart|kick start|sale gear|crank|spiring"),
    ("Engine & Drive", "Fuel Tank & Hoses", r"fuel|hose"),
    ("Accessories", "Stickers", r"sticker"),
    ("Accessories", "Helmet & Riding Gear", r"helmet|goggle|key holder|battle holder|bottle holder|rain"),
    ("Accessories", "Other Accessories", r".*"),
]
EMOJI = {"Tires": "🛞", "Rims": "⚙️", "Spokes": "📍", "Engine Oil": "🛢️", "Gear & Fork Oil": "🛢️", "Coolant": "🧴", "Brake Fluid": "🧴",
 "Grease & Lubricants": "🧴", "Cleaners & Care": "🧽", "Signal Lights": "🟠", "Back Lights": "🔴", "Front Lights": "💡", "Bulbs": "💡",
 "Spark Plugs": "⚡", "Brake Parts": "🛑", "Exhaust & Muffler": "💨", "Side Mirrors": "🪞", "Handlebars & Grips": "🏍️",
 "Seats & Covers": "💺", "Top Box & Brackets": "📦", "Fenders & Panels": "🏍️", "Stands & Foot Rests": "🦶", "Suspension & Swing Arm": "🔧",
 "Chain & Sprocket": "⛓️", "Cables": "🔌", "Carburetor & Filters": "🌀", "CVT & Drive": "⚙️", "Fuel Tank & Hoses": "⛽",
 "Bolts & Fasteners": "🔩", "Stickers": "🏷️", "Helmet & Riding Gear": "🪖", "Other Accessories": "🏍️", "Tools": "🔧", "Valves & Accessories": "🛞"}

def classify(name):
    low = name.lower()
    for cat, grp, rx in RULES:
        if re.search(rx, low): return cat, grp
    return "Accessories", "Other Accessories"

def num(v):
    if v is None: return None
    m = re.search(r"\d+(?:\.\d+)?", str(v).replace(",", ""))
    return float(m.group()) if m else None

def read_items():
    ws = openpyxl.load_workbook(XLSX, data_only=True).worksheets[0]
    items, seen = [], {}
    for r in ws.iter_rows(min_row=2, values_only=True):
        raw, stock, price = r[0], r[2], r[7]
        if not raw or not str(raw).strip(): continue
        name = clean_name(raw); p = num(price)
        if p is None or p <= 0: continue            # "No Price" / blank rows are skipped
        st = num(stock) or 0
        cat, grp = classify(name); brand, is_product_brand, fits = find_brand(name)
        size, meas = extract(grp, name)
        key = " ".join(sorted(re.sub(r"[^a-z0-9 ]", "", name.lower()).split()))
        if key in seen:                              # same item listed twice: add the stock together
            seen[key]["stock"] += st; continue
        it = dict(name=name, category=cat, group=grp, brand=brand, pb=is_product_brand, fits=fits, size=size, meas=meas, price=p, stock=st)
        seen[key] = it; items.append(it)
    return items

PER_GROUP = {"Tires": 6, "Engine Oil": 6, "Side Mirrors": 4, "Rims": 4, "Spokes": 3}
SKIP_GROUPS = {"Tools", "Bolts & Fasteners", "Other Accessories", "Stickers", "Valves & Accessories"}

def pick_featured(items):
    by = collections.defaultdict(list)
    for it in items:
        if it["stock"] > 0 and it["group"] not in SKIP_GROUPS and not re.search(
                r"second|secand|assorted|asorted|^bracket (?!mdl)|l bracket|hair arrangement|receptacle|logo|hinges|^bulb penut", it["name"].lower()):
            by[(it["category"], it["group"])].append(it)
    chosen = []
    for key, lst in by.items():
        score = lambda i: (3 if i["pb"] else 0) + (1 if i["fits"] else 0) + (2 if i["size"] else 0) + (1 if i["meas"] else 0) + min(i["stock"], 10) / 20
        lst.sort(key=score, reverse=True)
        k, per_brand, got = PER_GROUP.get(key[1], 3), collections.Counter(), []
        for i in lst:
            if len(got) >= k: break
            if i["brand"] != "Generic" and per_brand[i["brand"]] >= 2: continue   # variety of brands; unbranded items are not capped
            got.append(i); per_brand[i["brand"]] += 1
        chosen += got
    return chosen

# CAR PARTS: the Excel has none, so these are SAMPLE rows (replace them in the admin Products page)
CAR = [
 ("Front Lights", "LED Headlight Bulb H4", "Philips", "H4", "12V | 60/55W", 1450, 1),
 ("Front Lights", "Halogen Headlight Bulb H7", "Osram", "H7", "12V | 55W", 520, 1),
 ("Back Lights", "LED Tail Light Assembly", "Depo", "Pair (L+R)", "420 x 120 mm", 3200, 1),
 ("Back Lights", "Brake Light Bulb", "Philips", "P21W", "12V | 21W", 180, 1),
 ("Front Wheel", "All-Season Tire (Front)", "Michelin", "185/65 R15", "Width 185 mm | Rim 15 in", 4800, 1),
 ("Front Wheel", "Wheel Bearing Kit", "NSK", "35 mm bore", "35 x 72 x 33 mm", 1900, 1),
 ("Back Wheel", "All-Season Tire (Rear)", "Michelin", "195/65 R15", "Width 195 mm | Rim 15 in", 5200, 1),
 ("Back Wheel", "Rear Shock Absorber", "KYB", "Standard", "Length 380 mm (extended)", 2800, 1),
 ("Brakes", "Front Brake Pad Set", "Bosch", "Front axle", "120 x 52 x 17 mm", 1650, 1),
 ("Brakes", "Brake Disc Rotor", "Brembo", "280 mm dia", "280 mm dia | 22 mm thick", 3900, 1),
]
CAR_EMOJI = {"Front Lights": "💡", "Back Lights": "🔴", "Front Wheel": "🛞", "Back Wheel": "🛞", "Brakes": "🛑"}
