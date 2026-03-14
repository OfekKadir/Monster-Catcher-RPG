from PIL import Image

def remove_fake_checkerboard(path):
    img = Image.open(path).convert("RGBA")
    width, height = img.size
    
    # We will do a targeted flood fill. The "transparent" background in this AI image consists of white/light gray and dark gray squares.
    # We will sample the top-left corner colors and remove anything matching them and their neighbors.
    
    bg_colors = set()
    # Sample along the top edge extensively
    for x in range(width):
        pixel = img.getpixel((x, 0))
        bg_colors.add(pixel[:3])
    
    # Also we know DALL-E fake checkerboards are usually combinations of #FFFFFF, #CCCCCC, #999999 type colors.
    def is_checkerboard(p):
        r, g, b = p[:3]
        # Is it a shade of gray?
        if abs(r-g) < 15 and abs(g-b) < 15 and abs(r-b) < 15:
            # Is it lighter than the gate? The gate is mostly very dark iron (almost black).
            if r > 100: # Lighter than dark iron
                return True
        return False

    visited = set()
    queue = [(0,0), (width-1, 0), (0, height-1), (width-1, height-1)]
    
    bg_pixels = set()
    
    head = 0
    while head < len(queue):
        x, y = queue[head]
        head += 1
        
        if (x, y) in visited: continue
        visited.add((x, y))
        
        pixel = img.getpixel((x, y))
        
        # We consider it background if it's transparent, or if it matches our checkerboard logic
        if pixel[3] < 255 or is_checkerboard(pixel):
            bg_pixels.add((x, y))
            for nx, ny in [(x+1, y), (x-1, y), (x, y+1), (x, y-1)]:
                if 0 <= nx < width and 0 <= ny < height:
                    queue.append((nx, ny))
                    
    # Make them transparent
    for (x, y) in bg_pixels:
        img.putpixel((x, y), (0, 0, 0, 0))
        
    img.save(path, "PNG")

if __name__ == '__main__':
    remove_fake_checkerboard("assets/textures/sprite_gate.png")
    print("Removed fake checkerboard.")
