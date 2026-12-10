#!/usr/bin/env python3
"""품목 실사 사진 생성 (Pollinations, 무료). IP당 45초 제한 → 간격 두고 배치 실행.

  python3 tools/gen_photos.py 0 4     # 0~3번
"""
import os, sys, time, json, urllib.parse, urllib.request

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, "..", "photos")
os.makedirs(OUT, exist_ok=True)

ITEMS = [
    ("apple", "fresh Korean apples, glossy red skin, water droplets"),
    ("strawberry", "fresh Korean strawberries, water droplets, green leaves"),
    ("shine-muscat", "Shine Muscat green grapes bunch, water droplets"),
    ("watermelon", "whole seedless watermelon with a sliced piece, water droplets"),
    ("tangerine", "fresh Jeju tangerines mandarins with green leaves"),
    ("banana", "ripe yellow banana bunch, clean studio backdrop"),
    ("cherry-tomato", "cherry tomatoes on the vine, water droplets"),
    ("cucumber", "fresh Korean cucumbers, water droplets, crisp"),
    ("green-onion", "fresh Korean green onions scallions, water droplets"),
    ("potato", "fresh Korean potatoes, clean skin, studio light"),
    ("onion", "fresh yellow onions, glossy skin, water droplets"),
    ("zucchini", "fresh Korean zucchini, dark green, water droplets"),
    ("beef", "premium Hanwoo Korean beef sirloin steak, marbled, on butcher paper"),
    ("pork-belly", "fresh Korean pork belly slices, marbled, on wooden board"),
    ("eggs", "fresh brown eggs in a carton, clean studio light"),
    ("mackerel", "fresh whole mackerel fish on ice, glistening"),
]

STYLE = ("professional commercial grocery product photography, glistening water droplets, "
         "ultra fresh, pristine bright seamless studio backdrop, soft natural shadow, "
         "centered composition, hyper realistic, high detail, advertising quality, "
         "no text, no watermark, no people")


def fetch(url, timeout=180):
    req = urllib.request.Request(url, headers={"User-Agent": "mart-pop-studio/1.0"})
    with urllib.request.urlopen(req, timeout=timeout) as r:
        return r.status, r.read()


def main():
    start = int(sys.argv[1]) if len(sys.argv) > 1 else 0
    end = int(sys.argv[2]) if len(sys.argv) > 2 else len(ITEMS)
    for idx in range(start, min(end, len(ITEMS))):
        name, desc = ITEMS[idx]
        path = os.path.join(OUT, f"{name}.jpg")
        if os.path.exists(path) and os.path.getsize(path) > 20000:
            print("skip", name)
            continue
        prompt = f"{desc}, {STYLE}"
        url = ("https://image.pollinations.ai/prompt/" + urllib.parse.quote(prompt) +
               f"?width=1024&height=1024&nologo=true&seed={1000 + idx * 37}&model=flux&enhance=true")
        for attempt in range(4):
            try:
                status, data = fetch(url)
                if status == 200 and len(data) > 20000:
                    with open(path, "wb") as f:
                        f.write(data)
                    print("ok", name, len(data))
                    break
                print("bad", name, status, len(data))
            except urllib.error.HTTPError as e:
                body = e.read()[:200]
                print("http", name, e.code, body)
                if e.code == 402:
                    time.sleep(55)
                    continue
            except Exception as e:
                print("err", name, repr(e)[:160])
            time.sleep(20)
        if idx < min(end, len(ITEMS)) - 1:
            time.sleep(48)


if __name__ == "__main__":
    main()
