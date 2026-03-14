from PIL import Image

def erase_leg(input_path, output_path, erase_side):
    """
    erase_side: 'left' erases the left half of legs, 'right' erases the right half.
    Strategy: find the bounding box of all opaque pixels, find the midpoint X,
    then in the bottom 45% of the sprite, make one side fully transparent.
    """
    img = Image.open(input_path).convert("RGBA")
    pixels = img.load()
    w, h = img.size

    # Find bounding box of all non-transparent pixels
    min_x, min_y, max_x, max_y = w, h, 0, 0
    for y in range(h):
        for x in range(w):
            if pixels[x, y][3] > 10:
                min_x = min(min_x, x)
                max_x = max(max_x, x)
                min_y = min(min_y, y)
                max_y = max(max_y, y)

    sprite_h = max_y - min_y
    mid_x = (min_x + max_x) // 2

    # Erase only the bottom 30% of the sprite (legs only, not the backpack)
    leg_start_y = min_y + int(sprite_h * 0.70)

    for y in range(leg_start_y, max_y + 1):
        for x in range(w):
            if pixels[x, y][3] > 10:  # only touch non-transparent
                if erase_side == 'left' and x < mid_x:
                    pixels[x, y] = (0, 0, 0, 0)
                elif erase_side == 'right' and x >= mid_x:
                    pixels[x, y] = (0, 0, 0, 0)

    img.save(output_path, "PNG")
    print(f"Saved: {output_path}")

base = "assets/textures/back_stand_v2_1772960962530.png"

erase_leg(base, "assets/textures/back_walk_right_only.png", "left")   # left leg erased → right leg visible
erase_leg(base, "assets/textures/back_walk_left_only.png",  "right")  # right leg erased → left leg visible

print("Done!")
