from PIL import Image
import os

def generate_walk_frames(filename, dX_left, dY_left, dX_right, dY_right):
    if not os.path.exists(filename):
        print(f"File not found: {filename}")
        return
        
    img = Image.open(filename).convert("RGBA")
    width, height = img.size
    
    # We will assume the bottom 30% of the sprite contains the legs
    leg_y_start = int(height * 0.7)
    
    # Walk 1 (Left Leg Shifted)
    walk1 = Image.new("RGBA", (width, height), (0, 0, 0, 0))
    # Copy top unchanged
    walk1.paste(img.crop((0, 0, width, leg_y_start)), (0, 0))
    
    # Left leg is roughly the left half of the bottom section
    left_leg_crop = img.crop((0, leg_y_start, width // 2, height))
    right_leg_crop = img.crop((width // 2, leg_y_start, width, height))
    
    # Paste right leg unchanged
    walk1.paste(right_leg_crop, (width // 2, leg_y_start))
    # Paste left leg shifted
    walk1.paste(left_leg_crop, (0 + dX_left, leg_y_start + dY_left))
    
    
    # Walk 2 (Right Leg Shifted)
    walk2 = Image.new("RGBA", (width, height), (0, 0, 0, 0))
    # Copy top unchanged
    walk2.paste(img.crop((0, 0, width, leg_y_start)), (0, 0))
    
    # Paste left leg unchanged
    walk2.paste(left_leg_crop, (0, leg_y_start))
    # Paste right leg shifted
    walk2.paste(right_leg_crop, (width // 2 + dX_right, leg_y_start + dY_right))
    
    
    # Save files
    base_name = filename.replace(".png", "")
    walk1.save(f"{base_name}_walk1.png", "PNG")
    walk2.save(f"{base_name}_walk2.png", "PNG")
    print(f"Generated frames for {base_name}")

if __name__ == '__main__':
    # For front/back, legs move up and slightly outward
    generate_walk_frames("assets/textures/player_voyager.png", -2, -4, 2, -4)
    generate_walk_frames("assets/textures/player_voyager_back.png", -2, -4, 2, -4)
    
    # For side profiles, the front leg usually moves forward and up, back leg stays or moves back
    # Left profile: left half is the 'back' of the character, right half is the 'front' leg
    generate_walk_frames("assets/textures/player_voyager_left.png", 0, -4, 3, -4)
    generate_walk_frames("assets/textures/player_voyager_right.png", -3, -4, 0, -4)
