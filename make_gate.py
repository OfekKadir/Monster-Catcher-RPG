from PIL import Image, ImageDraw

def create_gate():
    # 128x128 transparent png
    img = Image.new("RGBA", (128, 128), (0, 0, 0, 0))
    draw = ImageDraw.Draw(img)
    
    # Outer frame (dark metallic iron)
    frame_color = (25, 25, 25, 255)
    draw.rectangle([10, 0, 118, 20], fill=frame_color)  # Top bar
    draw.rectangle([10, 0, 30, 128], fill=frame_color)  # Left pillar
    draw.rectangle([98, 0, 118, 128], fill=frame_color) # Right pillar
    
    # Inner bars and horizontal reinforcements
    bar_color = (40, 40, 40, 255)
    for x in range(35, 90, 18):
        draw.rectangle([x, 20, x+6, 128], fill=bar_color)
        
    draw.rectangle([30, 60, 98, 68], fill=bar_color) # Middle crossbar
    
    img.save("assets/textures/black_gate.png")

if __name__ == '__main__':
    create_gate()
    print("Gate created.")
