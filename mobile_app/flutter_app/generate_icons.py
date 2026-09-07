import os
import math
from PIL import Image, ImageDraw

def create_ntalk_icon(size):
    # Create image with super-sampling for ultra smooth anti-aliasing
    scale = 4
    canvas_size = size * scale
    img = Image.new("RGBA", (canvas_size, canvas_size), (0, 0, 0, 0))
    draw = ImageDraw.Draw(img)

    # Coords base 64x64 mapped to canvas_size
    s = canvas_size / 64.0

    # 1. Orange background rounded rect
    corner_radius = int(14 * s)
    draw.rounded_rectangle(
        [0, 0, canvas_size - 1, canvas_size - 1],
        radius=corner_radius,
        fill="#F97316"
    )

    # 2. White circle
    cx, cy, r = 32 * s, 32 * s, 25 * s
    draw.ellipse([cx - r, cy - r, cx + r, cy + r], fill="#FFFFFF")

    # 3. Antenna
    ant_x = int(32 * s)
    ant_y1 = int(20 * s)
    ant_y2 = int(15 * s)
    draw.line([(ant_x, ant_y1), (ant_x, ant_y2)], fill="#252525", width=int(2 * s))
    
    ball_cx, ball_cy, ball_r = 32 * s, 12 * s, 3 * s
    draw.ellipse([ball_cx - ball_r, ball_cy - ball_r, ball_cx + ball_r, ball_cy + ball_r], fill="#F97316")

    # 4. Side accents (ears)
    side_w = 4 * s
    side_h = 11 * s
    side_r = int(2 * s)
    draw.rounded_rectangle(
        [11.5 * s, 28 * s, (11.5 + 4) * s, (28 + 11) * s],
        radius=side_r,
        fill="#F97316"
    )
    draw.rounded_rectangle(
        [48.5 * s, 28 * s, (48.5 + 4) * s, (28 + 11) * s],
        radius=side_r,
        fill="#F97316"
    )

    # 5. Robot Head (outer)
    head_r = int(12 * s)
    draw.rounded_rectangle(
        [14 * s, 20 * s, (14 + 36) * s, (20 + 29) * s],
        radius=head_r,
        fill="#FFFFFF",
        outline="#F97316",
        width=int(2 * s)
    )

    # 6. Screen (inner dark visor)
    screen_r = int(7 * s)
    draw.rounded_rectangle(
        [19 * s, 27 * s, (19 + 26) * s, (27 + 15) * s],
        radius=screen_r,
        fill="#252525"
    )

    # 7. Friendly glowing eyes (arcs)
    # Left eye
    eye1_box = [23.5 * s, 31 * s, 30.5 * s, 36 * s]
    draw.arc(eye1_box, start=180, end=0, fill="#F97316", width=int(2.4 * s))
    # Right eye
    eye2_box = [33.5 * s, 31 * s, 40.5 * s, 36 * s]
    draw.arc(eye2_box, start=180, end=0, fill="#F97316", width=int(2.4 * s))

    # 8. Chat bubble
    # Approximate bubble shape cleanly
    bubble_box = [24.5 * s, 43 * s, 52 * s, 58 * s]
    draw.rounded_rectangle(
        bubble_box,
        radius=int(7.5 * s),
        fill="#F97316"
    )
    # Tail
    tail_pts = [(38 * s, 57 * s), (33 * s, 62 * s), (33 * s, 57 * s)]
    draw.polygon(tail_pts, fill="#F97316")

    # Lines inside bubble
    draw.line([(34 * s, 49 * s), (45 * s, 49 * s)], fill="#FFFFFF", width=int(1.8 * s))
    draw.line([(34 * s, 52.5 * s), (41 * s, 52.5 * s)], fill="#FFFFFF", width=int(1.8 * s))

    # Resize down with Lanczos resampling for crisp, perfect edges
    final_img = img.resize((size, size), Image.Resampling.LANCZOS)
    return final_img

def main():
    base_dir = r"c:\Users\Krish\OneDrive\Desktop\FInals sem Internship\Coding\Backup new\chatbot\mobile_app\flutter_app"
    
    # Save master high-res icon
    app_logo_path = os.path.join(base_dir, "assets", "icons", "app_logo.png")
    os.makedirs(os.path.dirname(app_logo_path), exist_ok=True)
    master_icon = create_ntalk_icon(1024)
    master_icon.save(app_logo_path, "PNG")
    print(f"Generated master icon: {app_logo_path}")

    # Generate Android mipmap icons
    res_dir = os.path.join(base_dir, "android", "app", "src", "main", "res")
    android_sizes = {
        "mipmap-mdpi": 48,
        "mipmap-hdpi": 72,
        "mipmap-xhdpi": 96,
        "mipmap-xxhdpi": 144,
        "mipmap-xxxhdpi": 192,
    }

    for folder, px in android_sizes.items():
        folder_path = os.path.join(res_dir, folder)
        os.makedirs(folder_path, exist_ok=True)
        out_file = os.path.join(folder_path, "ic_launcher.png")
        icon = create_ntalk_icon(px)
        icon.save(out_file, "PNG")
        print(f"Saved {out_file} ({px}x{px})")

    # Generate web icons
    web_dir = os.path.join(base_dir, "web", "icons")
    os.makedirs(web_dir, exist_ok=True)
    for px in [192, 512]:
        out_file = os.path.join(web_dir, f"Icon-{px}.png")
        icon = create_ntalk_icon(px)
        icon.save(out_file, "PNG")
        print(f"Saved {out_file} ({px}x{px})")

    favicon_png = os.path.join(base_dir, "web", "favicon.png")
    fav_icon = create_ntalk_icon(64)
    fav_icon.save(favicon_png, "PNG")
    print(f"Saved {favicon_png} (64x64)")

if __name__ == "__main__":
    main()
