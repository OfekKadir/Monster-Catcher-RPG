from PIL import Image

def remove_all_checkerboard(path):
    img = Image.open(path).convert("RGBA")
    width, height = img.size
    
    # We know DALL-E fake checkerboards are usually combinations of #FFFFFF, #CCCCCC, #999999 type colors.
    # The iron bars are very dark gray/black.
    def is_checkerboard(p):
        r, g, b = p[:3]
        
        # Check for pure or near white
        if r > 240 and g > 240 and b > 240:
            return True
            
        # Check for gray squares (r,g,b are all very close to each other)
        if abs(r-g) < 15 and abs(g-b) < 15 and abs(r-b) < 15:
            # Check if it is a light/medium gray. Dark iron usually has r,g,b < 60 in this image.
            # The checkerboard gray is usually around 150-200.
            if r > 100: 
                return True
                
        return False

    # Check ALL pixels, not just flood fill, to get inside the bars
    for y in range(height):
        for x in range(width):
            pixel = img.getpixel((x, y))
            if pixel[3] > 0 and is_checkerboard(pixel):
                img.putpixel((x, y), (0, 0, 0, 0))
                
    img.save(path, "PNG")

if __name__ == '__main__':
    remove_all_checkerboard("assets/textures/sprite_gate.png")
    print("Removed checkerboard from everywhere.")
