"""Generate a wholly fictional one-page receipt image for optional live OCR."""
from PIL import Image, ImageDraw, ImageFont
from pathlib import Path
root = Path(__file__).resolve().parents[1]
font = "/usr/share/fonts/truetype/dejavu/DejaVuSansMono.ttf"
bold = "/usr/share/fonts/truetype/dejavu/DejaVuSansMono-Bold.ttf"
im = Image.new("RGB", (640, 510), "#fdfcf8")
d = ImageDraw.Draw(im)
d.rectangle((18,15,622,495), outline="#c4c3b9", width=2)
d.text((36,34),"RUPEELENS TEST STORE",font=ImageFont.truetype(bold,28), fill="#202420")
d.text((36,77),"FICTIONAL TEST RECEIPT",font=ImageFont.truetype(font,20),fill="#484c44")
lines=[
"DATE: 2026-12-25   REF: TEST-0007",
"--------------------------------",
"MILK 500ML  x2          INR 68.00",
"BASMATI RICE 1 KG      INR 145.00",
"GREEN PEAS 1 KG         INR 70.00",
"--------------------------------",
"SUBTOTAL               INR 283.00",
"DISCOUNT                 INR 3.00",
"TOTAL                  INR 280.00",
"--------------------------------",
"NO REAL PURCHASE OR PERSONAL DATA"]
for j,line in enumerate(lines):
 d.text((36,122+j*30),line,font=ImageFont.truetype(bold if j==8 else font,20),fill="#151b15")
im.save(root/"public"/"receipt-fixture.png",optimize=True)
