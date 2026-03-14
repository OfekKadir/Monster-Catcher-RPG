from PIL import Image

def flip_image():
    img = Image.open('assets/textures/player_voyager_left.png')
    flipped_img = img.transpose(Image.FLIP_LEFT_RIGHT)
    flipped_img.save('assets/textures/player_voyager_right.png')

if __name__ == '__main__':
    flip_image()
    print("Sprite flipped successfully.")
