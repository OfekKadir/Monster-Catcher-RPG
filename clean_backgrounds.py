import sys
from PIL import Image

def is_background_color(pixel):
    # Check for pure white or near white (often used as bg)
    if pixel[0] > 240 and pixel[1] > 240 and pixel[2] > 240:
        return True
    
    # Check for checkerboard gray (often exactly 204, 204, 204 or similar)
    if abs(pixel[0] - 204) < 10 and abs(pixel[1] - 204) < 10 and abs(pixel[2] - 204) < 10:
        return True
    if abs(pixel[0] - 255) < 10 and abs(pixel[1] - 255) < 10 and abs(pixel[2] - 255) < 10:
        return True
    
    # Another common checkerboard gray is 153, 153, 153
    if abs(pixel[0] - 153) < 10 and abs(pixel[1] - 153) < 10 and abs(pixel[2] - 153) < 10:
        return True
        
    return False

def clean_image(path):
    img = Image.open(path).convert("RGBA")
    width, height = img.size
    
    # Flood fill from the corners to find connected background pixels
    visited = set()
    queue = [(0, 0), (width-1, 0), (0, height-1), (width-1, height-1), (0, height//2), (width-1, height//2)]
    
    bg_pixels = set()
    
    while queue:
        x, y = queue.pop(0)
        if (x, y) in visited:
            continue
        visited.add((x, y))
        
        pixel = img.getpixel((x, y))
        # If it's transparent already, or matches our bg colors
        if pixel[3] == 0 or is_background_color(pixel):
            bg_pixels.add((x, y))
            for nx, ny in [(x+1, y), (x-1, y), (x, y+1), (x, y-1)]:
                if 0 <= nx < width and 0 <= ny < height:
                    queue.append((nx, ny))
                    
    # Now clear them
    for y in range(height):
        for x in range(width):
            if (x, y) in bg_pixels:
                img.putpixel((x, y), (0, 0, 0, 0))
                
    img.save(path, "PNG")

if __name__ == "__main__":
    clean_image("assets/textures/player_voyager_back.png")
    clean_image("assets/textures/player_voyager_left.png")
    print("Backgrounds processed successfully.")
