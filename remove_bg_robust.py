import sys
from PIL import Image

def flood_fill_transparent(path):
    img = Image.open(path).convert("RGBA")
    width, height = img.size
    
    # Grab colors along the borders
    bg_colors = []
    for x in range(width):
        bg_colors.append(img.getpixel((x, 0)))
        bg_colors.append(img.getpixel((x, height-1)))
    for y in range(height):
        bg_colors.append(img.getpixel((0, y)))
        bg_colors.append(img.getpixel((width-1, y)))
        
    def is_bg(pixel):
        # Pure/near white
        if pixel[0] > 230 and pixel[1] > 230 and pixel[2] > 230: return True
        # Checkerboard gray
        if abs(pixel[0]-204) < 10 and abs(pixel[1]-204) < 10 and abs(pixel[2]-204) < 10: return True
        # Match border colors roughly
        for c in bg_colors:
            if abs(pixel[0]-c[0]) < 15 and abs(pixel[1]-c[1]) < 15 and abs(pixel[2]-c[2]) < 15:
                return True
        return False

    visited = set()
    queue = []
    
    for x in range(width):
        queue.append((x, 0))
        queue.append((x, height-1))
    for y in range(height):
        queue.append((0, y))
        queue.append((width-1, y))
        
    bg_pixels = set()
    
    # Process queue like a true queue (prevent pop(0) slowdown by using a real set-based expansion or index)
    head = 0
    while head < len(queue):
        x, y = queue[head]
        head += 1
        
        if (x, y) in visited: continue
        visited.add((x, y))
        
        pixel = img.getpixel((x, y))
        if pixel[3] < 255 or is_bg(pixel):
            bg_pixels.add((x, y))
            for nx, ny in [(x+1, y), (x-1, y), (x, y+1), (x, y-1)]:
                if 0 <= nx < width and 0 <= ny < height:
                    queue.append((nx, ny))
                    
    for (x, y) in bg_pixels:
        img.putpixel((x, y), (0,0,0,0))
        
    img.save(path, "PNG")

if __name__ == "__main__":
    frames = [
        "assets/textures/back_stand_v2_1772960962530.png",
        "assets/textures/back_no_left_leg_v2_1772960976165.png",
        "assets/textures/back_no_right_leg_v2_1772960992125.png"
    ]
    for frame in frames:
        flood_fill_transparent(frame)
        print(f"Cleaned {frame}")
    print("Robust background removal complete.")
