#!/usr/bin/env python3
"""
Pixel-art mercenary sprite sheet generator (The Black Muster style, side view).

Generates a complete 32x32 action sprite sheet:
  idle, walk, run, backward, swing, thrust, parry, jump, hurt, death

Outputs (into assets/sprites/):
  mercenary_sheet.png          - raw sheet, transparent bg, 1x
  mercenary_sheet_4x.png       - nearest-neighbour scaled preview
  mercenary_sheet_labeled.png  - scaled preview with row labels + grid
  preview.gif                  - animated preview of every action
  actions/<name>.png           - per-action strips
  mercenary.json               - frame metadata (columns, rows, fps, loops)

Run:  .venv/bin/python tools/generate_mercenary_sprites.py
"""

import json
import math
import os

from PIL import Image, ImageDraw, ImageFont

# --------------------------------------------------------------------------
# Config
# --------------------------------------------------------------------------
FW = FH = 32          # frame size
GROUND = 28           # y of the soles (outline can use y=29..30)
CX = 12               # body centre x when standing (suits a 32px frame:
                      # leaves room on the right for the sword reach)
OUT_DIR = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))),
                       "assets", "sprites")
SHEET_COLS = 6

# --------------------------------------------------------------------------
# Palette (muted medieval / mercenary)
# --------------------------------------------------------------------------
OUTLINE  = (18, 18, 28, 255)
STEEL    = (184, 184, 200, 255)
STEEL_L  = (222, 222, 235, 255)
STEEL_D  = (110, 110, 130, 255)
DARK     = (24, 24, 34, 255)
SKIN     = (224, 172, 105, 255)
SKIN_D   = (198, 134, 66, 255)
TUNIC    = (58, 63, 82, 255)
TUNIC_D  = (40, 44, 60, 255)
LEATHER  = (107, 74, 47, 255)
LEATHER_D= (77, 52, 33, 255)
PANTS    = (46, 48, 62, 255)
PANTS_D  = (34, 36, 48, 255)
BOOT     = (66, 48, 34, 255)
BOOT_D   = (48, 35, 25, 255)
BLADE    = (207, 214, 228, 255)
BLADE_D  = (150, 158, 178, 255)
BLADE_L  = (240, 244, 252, 255)
GOLD     = (212, 160, 60, 255)
RED      = (200, 64, 64, 255)
SHIELD   = (122, 86, 54, 255)
GLEAM    = (255, 255, 255, 200)

# --------------------------------------------------------------------------
# Geometry constants
# --------------------------------------------------------------------------
TORSO_TOP = 14
HIP_Y = 21
SH_FRONT = (CX + 2, 15)   # front shoulder
SH_BACK  = (CX - 2, 15)   # back shoulder
ARM_LEN = 6
HIP_BACK = (CX - 2, HIP_Y)
HIP_FRONT = (CX + 1, HIP_Y)
SHIELD_HOME = (CX - 5, 18)      # buckler resting position (behind body)
SHIELD_UP = (CX + 1, 14)        # buckler raised in front (parry)
BLADE_LEN = 10


class Pose:
    """Per-frame parameters."""

    def __init__(self, bob=0, lean=0, dx=0, foot_back=(0, 0), foot_front=(0, 0),
                 arm=55.0, sword=None, shield=SHIELD_HOME, shield_front=False,
                 rot=0.0, effects=None, arm_back=30.0):
        self.bob = bob            # whole-body y offset (negative = up)
        self.lean = lean          # upper-body x offset
        self.dx = dx              # whole-body x offset (used by death)
        self.foot_back = foot_back    # (dx, lift)
        self.foot_front = foot_front
        self.arm = arm            # front-arm angle, deg, 0 = east, + = down
        self.sword = arm if sword is None else sword
        self.shield = shield      # buckler centre (upper-layer coords)
        self.shield_front = shield_front
        self.rot = rot            # whole-body fall rotation (deg, CCW)
        self.effects = effects or []   # drawn after the outline pass
        self.arm_back = arm_back  # back-arm angle (shield hand)


# --------------------------------------------------------------------------
# Primitives
# --------------------------------------------------------------------------
def put(img, x, y, c):
    x, y = int(round(x)), int(round(y))
    if 0 <= x < FW and 0 <= y < FH:
        img.putpixel((x, y), c)


def bresenham(x0, y0, x1, y1):
    x0, y0, x1, y1 = int(round(x0)), int(round(y0)), int(round(x1)), int(round(y1))
    pts = []
    dx, dy = abs(x1 - x0), abs(y1 - y0)
    sx = 1 if x1 >= x0 else -1
    sy = 1 if y1 >= y0 else -1
    err = dx - dy
    while True:
        pts.append((x0, y0))
        if x0 == x1 and y0 == y1:
            break
        e2 = 2 * err
        if e2 > -dy:
            err -= dy
            x0 += sx
        if e2 < dx:
            err += dx
            y0 += sy
    return pts


def thick_line(img, x0, y0, x1, y1, color, thick=1):
    for (x, y) in bresenham(x0, y0, x1, y1):
        if thick == 1:
            put(img, x, y, color)
        else:
            half = thick // 2
            for oy in range(thick):
                for ox in range(thick):
                    put(img, x - half + ox, y - half + oy, color)


def disc(img, cx, cy, r, color):
    for y in range(int(cy - r), int(cy + r) + 1):
        for x in range(int(cx - r), int(cx + r) + 1):
            if (x - cx) ** 2 + (y - cy) ** 2 <= r * r + 0.26:
                put(img, x, y, color)


# --------------------------------------------------------------------------
# Body parts (drawn on a layer canvas at natural coords)
# --------------------------------------------------------------------------
def draw_leg(img, hip, foot, back=False):
    fx, fy = foot
    hx, hy = hip
    pants = PANTS_D if back else PANTS
    boot = BOOT_D if back else BOOT
    # knee slightly forward when the leg swings forward
    knee_x = (hx + fx) / 2 + (1 if fx > hx else 0)
    thick_line(img, hx, hy, knee_x, (hy + fy) / 2, pants, 3)
    thick_line(img, knee_x, (hy + fy) / 2, fx, fy, pants, 3)
    # boot: bottom rows + toe pointing forward (right)
    for y in range(fy - 2, fy + 1):
        for x in range(fx - 1, fx + 2):
            put(img, x, y, boot)
    put(img, fx + 2, fy, boot)
    put(img, fx + 2, fy - 1, boot if not back else BOOT_D)


def draw_torso(img, lean=0, bob=0):
    # torso block
    for y in range(TORSO_TOP, HIP_Y + 1):
        x0, x1 = (CX - 4, CX + 4) if y > TORSO_TOP else (CX - 3, CX + 3)
        if y == HIP_Y:
            x0, x1 = CX - 3, CX + 3
        for x in range(x0, x1 + 1):
            c = TUNIC_D if x == x0 else TUNIC  # shaded left edge
            put(img, x, y, c)
    # belt + buckle
    for x in range(CX - 4, CX + 5):
        put(img, x, 19, LEATHER)
    put(img, CX - 1, 19, GOLD)
    put(img, CX, 19, GOLD)
    # baldric (leather strap across chest)
    for x, y in [(CX - 3, 15), (CX - 2, 16), (CX - 1, 17), (CX, 17)]:
        put(img, x, y, LEATHER)
    # front pauldron
    px0, py0 = CX + 2, TORSO_TOP
    for y in range(py0, py0 + 3):
        for x in range(px0, px0 + 3):
            if (x, y) == (px0 + 2, py0) or (x, y) == (px0, py0 + 2):
                continue
            put(img, x, y, STEEL_D if y == py0 + 2 else STEEL)
    put(img, px0, py0, STEEL_L)


def draw_head(img):
    # helmet
    for y in range(7, 12):
        x0, x1 = (CX - 2, CX + 3) if y == 7 else (CX - 3, CX + 4)
        for x in range(x0, x1 + 1):
            c = STEEL_L if y == 7 else (STEEL_D if x == CX - 3 else STEEL)
            put(img, x, y, c)
    # visor slit
    for x in range(CX, CX + 4):
        put(img, x, 10, DARK)
    # face / chin
    for x in range(CX, CX + 4):
        put(img, x, 12, SKIN)
    put(img, CX + 4, 12, SKIN_D)
    for x in range(CX + 1, CX + 4):
        put(img, x, 13, SKIN)
    put(img, CX + 4, 13, SKIN_D)
    put(img, CX - 1, 12, STEEL_D)   # jaw guard
    put(img, CX - 1, 13, STEEL_D)
    # red plume trailing behind
    for x, y in [(CX - 4, 6), (CX - 5, 7), (CX - 4, 7), (CX - 3, 6)]:
        put(img, x, y, RED)


def draw_sword(img, hx, hy, ang_deg):
    a = math.radians(ang_deg)
    dx, dy = math.cos(a), math.sin(a)
    pxv, pyv = -dy, dx
    # pommel + grip
    put(img, hx - dx, hy - dy, GOLD)
    put(img, hx, hy, LEATHER_D)
    # cross guard
    gx, gy = hx + dx * 2, hy + dy * 2
    for t in (-1, 0, 1):
        put(img, gx + pxv * t, gy + pyv * t, STEEL_D)
    # blade (2px wide: lit edge + shaded edge)
    for i in range(BLADE_LEN):
        t = 3 + i
        x, y = hx + dx * t, hy + dy * t
        c = BLADE if i < BLADE_LEN - 1 else BLADE_L
        put(img, x, y, c)
        put(img, x + pxv, y + pyv, BLADE_D if i < BLADE_LEN - 1 else BLADE)


def draw_buckler(img, cx, cy):
    for y in range(int(cy - 4), int(cy + 5)):
        for x in range(int(cx - 4), int(cx + 5)):
            d2 = (x - cx) ** 2 + (y - cy) ** 2
            if d2 <= 16.3:
                if d2 >= 9.5:
                    put(img, x, y, LEATHER_D)      # rim
                elif d2 <= 2.4:
                    put(img, x, y, STEEL)          # iron boss
                else:
                    put(img, x, y, SHIELD)         # wooden field
    # highlight rivet
    put(img, cx - 2, cy - 2, GOLD)


def arm_hand(sh, ang_deg, length=ARM_LEN):
    a = math.radians(ang_deg)
    return (sh[0] + math.cos(a) * length, sh[1] + math.sin(a) * length)


# --------------------------------------------------------------------------
# Frame renderer
# --------------------------------------------------------------------------
def render_frame(pose: Pose) -> Image.Image:
    """Compose one frame (no outline, no effects yet)."""
    lower = Image.new("RGBA", (FW, FH), (0, 0, 0, 0))
    upper = Image.new("RGBA", (FW, FH), (0, 0, 0, 0))

    # ---- legs ------------------------------------------------------------
    bx, bl = pose.foot_back
    fx, fl = pose.foot_front
    draw_leg(lower, HIP_BACK, (HIP_BACK[0] + bx, GROUND - bl))
    draw_leg(lower, HIP_FRONT, (HIP_FRONT[0] + fx, GROUND - fl), back=True)

    # ---- back arm + buckler (behind torso) -------------------------------
    if not pose.shield_front:
        hand_b = arm_hand(SH_BACK, pose.arm_back, ARM_LEN - 1)
        thick_line(upper, SH_BACK[0], SH_BACK[1], hand_b[0], hand_b[1], TUNIC_D, 2)
        draw_buckler(upper, *pose.shield)

    # ---- torso + head ----------------------------------------------------
    draw_torso(upper)
    draw_head(upper)

    # ---- front arm + sword ----------------------------------------------
    hand = arm_hand(SH_FRONT, pose.arm)
    thick_line(upper, SH_FRONT[0], SH_FRONT[1], hand[0], hand[1], TUNIC_D, 2)
    draw_sword(upper, hand[0], hand[1], pose.sword)
    put(upper, hand[0], hand[1], SKIN)          # fist on top of the grip

    # ---- parry: buckler in front ----------------------------------------
    if pose.shield_front:
        hand_b = arm_hand(SH_BACK, pose.arm_back, ARM_LEN - 1)
        thick_line(upper, SH_BACK[0], SH_BACK[1], hand_b[0], hand_b[1], TUNIC_D, 2)
        draw_buckler(upper, *pose.shield)

    # ---- compose ---------------------------------------------------------
    frame = Image.new("RGBA", (FW, FH), (0, 0, 0, 0))
    frame.paste(lower, (pose.dx, pose.bob), lower)
    frame.paste(upper, (pose.dx + pose.lean, pose.bob), upper)

    # ---- whole-body fall rotation ---------------------------------------
    if pose.rot:
        pivot = (CX + pose.dx + 1, GROUND)
        frame = frame.rotate(pose.rot, resample=Image.NEAREST, center=pivot)
    return frame


def add_outline(img: Image.Image) -> Image.Image:
    """1px dark outline on transparent pixels touching the silhouette."""
    src = img.load()
    out = img.copy()
    dst = out.load()
    for y in range(FH):
        for x in range(FW):
            if src[x, y][3] != 0:
                continue
            touch = False
            for nx, ny in ((x - 1, y), (x + 1, y), (x, y - 1), (x, y + 1)):
                if 0 <= nx < FW and 0 <= ny < FH and src[nx, ny][3] != 0:
                    touch = True
                    break
            if touch:
                dst[x, y] = OUTLINE
    return out


def draw_effects(img: Image.Image, effects):
    """Effects drawn after the outline (arc slices, gleams)."""
    for kind, data in effects:
        if kind == "arc":
            cx, cy, r, a0, a1 = data
            steps = 12
            for i in range(steps):
                a = math.radians(a0 + (a1 - a0) * i / (steps - 1))
                x, y = cx + math.cos(a) * r, cy + math.sin(a) * r
                alpha = 220 - i * 15
                put(img, x, y, (255, 255, 255, max(alpha, 70)))
        elif kind == "gleam":
            for (x, y) in data:
                put(img, x, y, GLEAM)


# --------------------------------------------------------------------------
# Animations
# --------------------------------------------------------------------------
WALK_FOOT = [(4, 0), (2, 0), (0, 1), (-3, 0), (-1, 2), (2, 1)]
RUN_FOOT = [(6, 0), (3, 0), (0, 2), (-4, 1), (-2, 3), (3, 2)]
BACK_FOOT = [(3, 0), (0, 1), (-2, 1), (-4, 0), (-1, 0), (2, 1)]


def build_actions():
    actions = {}

    # -- idle (breathing) --------------------------------------------------
    idle = []
    for (bob, arm) in [(0, 48), (0, 46), (-1, 48), (0, 50)]:
        idle.append(Pose(bob=bob, arm=arm,
                         foot_back=(-1, 0), foot_front=(3, 0), arm_back=32))
    actions["idle"] = dict(frames=idle, fps=6, loop=True)

    # -- walk --------------------------------------------------------------
    walk = []
    for i in range(6):
        walk.append(Pose(bob=[0, -1, 0, 0, -1, 0][i],
                         foot_back=WALK_FOOT[i],
                         foot_front=WALK_FOOT[(i + 3) % 6],
                         arm=[42, 46, 50, 52, 50, 46][i], arm_back=30))
    actions["walk"] = dict(frames=walk, fps=10, loop=True)

    # -- run ---------------------------------------------------------------
    run = []
    for i in range(6):
        run.append(Pose(bob=[0, -1, -2, -1, 0, -1][i], lean=1,
                        foot_back=RUN_FOOT[i],
                        foot_front=RUN_FOOT[(i + 3) % 6],
                        arm=[30, 40, 50, 46, 36, 30][i], arm_back=45))
    actions["run"] = dict(frames=run, fps=14, loop=True)

    # -- backward ----------------------------------------------------------
    back = []
    for i in range(6):
        back.append(Pose(bob=[0, -1, 0, 0, -1, 0][i], lean=-1,
                         foot_back=BACK_FOOT[i],
                         foot_front=BACK_FOOT[(i + 3) % 6],
                         arm=[45, 50, 45, 40, 45, 50][i], arm_back=35))
    actions["backward"] = dict(frames=back, fps=10, loop=True)

    # -- swing (downward diagonal slash) -----------------------------------
    swing = [
        Pose(bob=1, lean=-1, foot_back=(-3, 0), foot_front=(4, 0),
             arm=-85, sword=-148, arm_back=-40),                              # windup, blade cocked behind head
        Pose(bob=0, lean=0, foot_back=(-3, 0), foot_front=(4, 0),
             arm=-45, sword=-25, arm_back=-10,
             effects=[("arc", (SH_FRONT[0] + 1, SH_FRONT[1], 14, -110, -45))]),
        Pose(bob=0, lean=1, foot_back=(-3, 0), foot_front=(5, 0),
             arm=25, sword=22, arm_back=10,
             effects=[("arc", (SH_FRONT[0] + 1, SH_FRONT[1], 14, -45, 20))]),  # strike
        Pose(bob=1, lean=1, foot_back=(-3, 0), foot_front=(4, 0),
             arm=45, arm_back=20),                                             # follow-through
        Pose(bob=0, lean=0, foot_back=(-2, 0), foot_front=(4, 0),
             arm=50, arm_back=30),                                             # recover
    ]
    actions["swing"] = dict(frames=swing, fps=12, loop=False)

    # -- thrust (lunge stab) ----------------------------------------------
    thrust = [
        Pose(bob=0, lean=0, foot_back=(-3, 0), foot_front=(3, 0),
             arm=135, arm_back=40),                                            # coil low behind
        Pose(bob=0, lean=0, dx=-2, foot_back=(-4, 1), foot_front=(6, 0),
             arm=8, sword=5, arm_back=20),                                     # lunge
        Pose(bob=0, lean=0, dx=-2, foot_back=(-4, 1), foot_front=(6, 0),
             arm=10, sword=8, arm_back=20),                                    # hold
        Pose(bob=0, lean=0, foot_back=(-2, 0), foot_front=(4, 0),
             arm=48, arm_back=30),                                             # recover
    ]
    actions["thrust"] = dict(frames=thrust, fps=12, loop=False)

    # -- parry (buckler up + blade guard) ----------------------------------
    parry = [
        Pose(bob=0, lean=-1, foot_back=(-2, 0), foot_front=(3, 0),
             arm=-35, sword=-35, shield=(SHIELD_UP[0] - 1, SHIELD_UP[1] + 1),
             shield_front=True, arm_back=-70),                                 # raise
        Pose(bob=0, lean=0, foot_back=(-2, 0), foot_front=(3, 0),
             arm=-45, sword=-40, shield=SHIELD_UP, shield_front=True, arm_back=-80,
             effects=[("gleam", [(SHIELD_UP[0] - 4, SHIELD_UP[1] - 4),
                                 (SHIELD_UP[0] + 4, SHIELD_UP[1] - 4)])]),     # hold + flash
        Pose(bob=0, lean=0, foot_back=(-2, 0), foot_front=(3, 0),
             arm=-45, sword=-40, shield=SHIELD_UP, shield_front=True, arm_back=-80),  # hold
        Pose(bob=0, lean=0, foot_back=(-1, 0), foot_front=(3, 0),
             arm=48, arm_back=32),                                             # lower
    ]
    actions["parry"] = dict(frames=parry, fps=8, loop=False)

    # -- jump --------------------------------------------------------------
    jump = [
        Pose(bob=2, foot_back=(-2, 0), foot_front=(3, 0),
             arm=45, sword=45, arm_back=40),                                    # crouch
        Pose(bob=-2, foot_back=(0, 1), foot_front=(1, 1),
             arm=35, sword=30, arm_back=25),                                    # launch
        Pose(bob=-5, foot_back=(-1, 3), foot_front=(2, 4),
             arm=45, sword=40, arm_back=35),                                    # apex, legs tucked
        Pose(bob=-2, foot_back=(0, 1), foot_front=(1, 1),
             arm=30, sword=28, arm_back=20),                                    # fall
    ]
    actions["jump"] = dict(frames=jump, fps=8, loop=False)

    # -- hurt --------------------------------------------------------------
    hurt = [
        Pose(bob=1, lean=-1, foot_back=(-3, 0), foot_front=(2, 0),
             arm=-30, sword=-50, arm_back=-25),
        Pose(bob=0, lean=-2, foot_back=(-4, 0), foot_front=(1, 0),
             arm=-45, sword=-58, arm_back=-40),
        Pose(bob=1, lean=-1, foot_back=(-3, 0), foot_front=(2, 0),
             arm=-25, sword=-45, arm_back=-15),
    ]
    actions["hurt"] = dict(frames=hurt, fps=8, loop=False)

    # -- death (stagger, then fall backward around the feet) ---------------
    # (lean, bob, arm, rot, dx, shield)
    death_spec = [
        (-1, 0, -50, 0, 2, SHIELD_HOME),
        (-3, 1, -45, 0, 4, SHIELD_HOME),
        (-2, 1, 70, 30, 8, (CX - 3, 16)),
        (0, 1, 95, 55, 10, (CX - 3, 16)),
        (0, 1, 100, 75, 10, (CX - 3, 16)),
        (0, 1, 100, 80, 10, (CX - 3, 16)),
    ]
    death = []
    for (lean, bob, arm, rot, dx, shield) in death_spec:
        death.append(Pose(bob=bob, lean=lean, dx=dx, arm=arm, shield=shield,
                          foot_back=(-2, 0), foot_front=(3, 0),
                          arm_back=arm + 15, rot=rot))
    actions["death"] = dict(frames=death, fps=8, loop=False)

    return actions


# --------------------------------------------------------------------------
# Sheet assembly
# --------------------------------------------------------------------------
VARIANTS = {
    # company colours: tunic / tunic shadow / trousers / plume
    "crimson": {TUNIC: (104, 52, 60, 255), TUNIC_D: (76, 38, 46, 255),
                PANTS: (58, 46, 54, 255), PANTS_D: (44, 34, 40, 255),
                RED: (230, 150, 70, 255)},
    "olive": {TUNIC: (74, 84, 54, 255), TUNIC_D: (54, 62, 40, 255),
              PANTS: (52, 56, 44, 255), PANTS_D: (40, 44, 34, 255),
              RED: (210, 190, 90, 255)},
    # the royal heir: ivory-blue tunic, gold plume
    "royal": {TUNIC: (86, 110, 176, 255), TUNIC_D: (62, 82, 140, 255),
              PANTS: (52, 56, 80, 255), PANTS_D: (40, 42, 62, 255),
              RED: (224, 178, 74, 255)},
    # night / outcast: charcoal + silver plume
    "night": {TUNIC: (46, 48, 56, 255), TUNIC_D: (33, 34, 40, 255),
              PANTS: (38, 39, 46, 255), PANTS_D: (29, 30, 35, 255),
              RED: (186, 190, 202, 255)},
    # villagers
    "straw": {TUNIC: (128, 100, 62, 255), TUNIC_D: (98, 76, 48, 255),
              PANTS: (70, 62, 50, 255), PANTS_D: (54, 48, 38, 255),
              RED: (170, 150, 96, 255)},
    "plum": {TUNIC: (96, 66, 96, 255), TUNIC_D: (72, 50, 74, 255),
             PANTS: (56, 50, 64, 255), PANTS_D: (43, 39, 50, 255),
             RED: (190, 130, 160, 255)},
}


def remap_palette(img: Image.Image, mapping) -> Image.Image:
    out = img.copy()
    px = out.load()
    for y in range(out.height):
        for x in range(out.width):
            c = px[x, y]
            if c in mapping:
                px[x, y] = mapping[c]
    return out


def main():
    os.makedirs(os.path.join(OUT_DIR, "actions"), exist_ok=True)
    actions = build_actions()

    n_rows = len(actions)
    sheet = Image.new("RGBA", (SHEET_COLS * FW, n_rows * FH), (0, 0, 0, 0))
    meta = {
        "image": "mercenary_sheet.png",
        "frame_width": FW,
        "frame_height": FH,
        "columns": SHEET_COLS,
        "rows": n_rows,
        "pivot": {"x": CX + 1, "y": GROUND + 1},
        "actions": {},
    }

    row = 0
    row_images = {}
    for name, act in actions.items():
        frames = []
        for i, pose in enumerate(act["frames"]):
            fr = add_outline(render_frame(pose))
            draw_effects(fr, pose.effects)
            frames.append(fr)
            sheet.paste(fr, (i * FW, row * FH), fr)
        strip = Image.new("RGBA", (FW * len(frames), FH), (0, 0, 0, 0))
        for i, fr in enumerate(frames):
            strip.paste(fr, (i * FW, 0), fr)
        strip.save(os.path.join(OUT_DIR, "actions", f"{name}.png"))
        row_images[name] = frames
        meta["actions"][name] = {
            "row": row,
            "frames": len(frames),
            "fps": act["fps"],
            "loop": act["loop"],
        }
        row += 1

    sheet.save(os.path.join(OUT_DIR, "mercenary_sheet.png"))

    # palette-swapped company variants
    for vname, mapping in VARIANTS.items():
        remap_palette(sheet, mapping).save(
            os.path.join(OUT_DIR, f"mercenary_sheet_{vname}.png"))
    meta["variants"] = [f"mercenary_sheet_{v}.png" for v in VARIANTS]

    # 4x nearest-neighbour preview
    big = sheet.resize((sheet.width * 4, sheet.height * 4), Image.NEAREST)
    big.save(os.path.join(OUT_DIR, "mercenary_sheet_4x.png"))

    # labelled preview (grid + row names + frame numbers)
    font = ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf", 18)
    small = ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf", 14)
    pad_l, pad_t, pad = 150, 44, 4
    lbl = Image.new("RGBA", (pad_l + big.width + pad, pad_t + big.height + pad),
                    (24, 24, 34, 255))
    d = ImageDraw.Draw(lbl)
    d.text((pad_l, 8), "THE BLACK MUSTER MERCENARY — SPRITE SHEET (4x)", font=font,
           fill=(230, 230, 240, 255))
    for c in range(SHEET_COLS + 1):
        x = pad_l + c * FW * 4
        d.line([(x, pad_t), (x, pad_t + big.height)], fill=(70, 70, 90, 255))
    row = 0
    for name, act in actions.items():
        y0 = pad_t + row * FH * 4
        d.line([(pad_l, y0), (pad_l + big.width, y0)], fill=(70, 70, 90, 255))
        d.text((8, y0 + FH * 2 - 10), name, font=small, fill=(240, 200, 90, 255))
        row += 1
    d.line([(pad_l, pad_t + big.height), (pad_l + big.width, pad_t + big.height)],
           fill=(70, 70, 90, 255))
    lbl.paste(big, (pad_l, pad_t))
    # grid + frame numbers on top of the pasted pixels
    d = ImageDraw.Draw(lbl)
    for c in range(SHEET_COLS + 1):
        x = pad_l + c * FW * 4
        d.line([(x, pad_t), (x, pad_t + big.height)], fill=(90, 90, 120, 140))
    row = 0
    for name, act in actions.items():
        y0 = pad_t + row * FH * 4
        d.line([(pad_l, y0), (pad_l + big.width, y0)], fill=(90, 90, 120, 140))
        for i in range(len(act["frames"])):
            d.text((pad_l + i * FW * 4 + 5, y0 + 5), str(i),
                   font=small, fill=(255, 255, 255, 150))
        row += 1
    lbl.save(os.path.join(OUT_DIR, "mercenary_sheet_labeled.png"))

    # animated GIF preview
    gif_frames = []
    gif_durs = []
    scale = 4
    bar = 22
    for name, act in actions.items():
        frames = row_images[name]
        if act["loop"]:
            seq = frames * 3
        else:
            seq = frames + [frames[-1]] * 3      # play once, hold the last pose
        d_ms = max(int(1000 / act["fps"]), 40)
        for fr in seq:
            g = Image.new("RGBA", (FW * scale, FH * scale + bar), (24, 24, 34, 255))
            big_fr = fr.resize((FW * scale, FH * scale), Image.NEAREST)
            g.paste(big_fr, (0, bar), big_fr)
            dg = ImageDraw.Draw(g)
            dg.text((6, 3), name.upper(), font=small, fill=(240, 200, 90, 255))
            gif_frames.append(g.convert("P", palette=Image.ADAPTIVE, colors=64))
            gif_durs.append(d_ms)
    gif_frames[0].save(
        os.path.join(OUT_DIR, "preview.gif"),
        save_all=True, append_images=gif_frames[1:],
        duration=gif_durs, loop=0, disposal=2)

    with open(os.path.join(OUT_DIR, "mercenary.json"), "w") as f:
        json.dump(meta, f, indent=2)

    print(f"sheet  : {SHEET_COLS * FW}x{n_rows * FH} px  ({n_rows} actions)")
    for name, a in meta["actions"].items():
        print(f"  {name:<10} row {a['row']}  {a['frames']} frames  {a['fps']} fps  loop={a['loop']}")
    print(f"out    : {OUT_DIR}")


if __name__ == "__main__":
    main()
