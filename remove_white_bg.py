import sys
from PIL import Image

def remove_background(image_path):
    img = Image.open(image_path).convert("RGBA")
    datas = img.getdata()
    
    new_data = []
    # Both sprites have issues. The back one has a gray/white checkerboard,
    # the left one has a solid white block. We will just remove any pixel that is very close to white,
    # and for the checkerboard, we might need to remove grays as well, but let's check a corner pixel first.
    
    # Let's use a flood fill approach from the top-left corner instead, to be safe.
    
    # Actually, the simplest approach for these AI images is to flood fill transparency from (0,0).
    width, height = img.size
    
    # We do a BFS from (0,0) to find all "background" pixels
    visited = set()
    queue = [(0, 0), (width-1, 0), (0, height-1), (width-1, height-1)]
    
    bg_pixels = set()
    
    def color_distance(c1, c2):
        return sum(abs(a-b) for a, b in zip(c1[:3], c2[:3]))
        
    # We treat any pixel that's white or gray (checkerboard) as background if it connects to the edge.
    while queue:
        x, y = queue.pop(0)
        if (x, y) in visited:
            continue
        visited.add((x, y))
        
        pixel = img.getpixel((x, y))
        # If the pixel is mostly white or light gray (like a checkerboard), it's background
        if pixel[0] > 200 and pixel[1] > 200 and pixel[2] > 200:
            bg_pixels.add((x, y))
            for nx, ny in [(x+1, y), (x-1, y), (x, y+1), (x, y-1)]:
                if 0 <= nx < width and 0 <= ny < height:
                    queue.append((nx, ny))
                    
    # Now set all bg pixels to transparent
    for y in range(height):
        for x in range(width):
            if (x, y) in bg_pixels:
                img.putpixel((x, y), (255, 255, 255, 0))

    img.save(image_path)

if __name__ == "__main__":
    remove_background(sys.argv[1])
