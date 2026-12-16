"""His trunk under the clothes, as level rings: half-width, half-depth, middle (game's z), squareness. And lines about it."""
from common import *
TORSO = [(1.56, .062, .064, -.006, 2), (1.515, .078, .074, -.008, 2), (1.485, .125, .09, -.008, 2), (1.45, .165, .104, -.004, 2.1), (1.40, .185, .116, .002, 2.2), (1.34, .187, .125, .008, 2.3), (1.25, .168, .119, .010, 2.2), (1.16, .143, .106, .006, 2.1), (1.085, .136, .102, .002, 2.1), (1.03, .147, .110, 0, 2.1), (.96, .172, .122, -.004, 2.1), (.90, .18, .122, -.006, 2.1), (.84, .18, .115, -.004, 2)]
_y = np.array([t[0] for t in TORSO])[::-1]; _c = [np.array([t[i] for t in TORSO])[::-1] for i in (1, 2, 3, 4)]
def _cr(y, c):
    """(smooth through the rings)"""
    y = np.clip(np.asarray(y, float), _y[0], _y[-1]); i = np.clip(np.searchsorted(_y, y, side='right') - 1, 0, len(_y) - 2); h = _y[i + 1] - _y[i]; t = (y - _y[i]) / h
    m = np.gradient(c, _y); return (2 * t ** 3 - 3 * t ** 2 + 1) * c[i] + (t ** 3 - 2 * t ** 2 + t) * h * m[i] + (-2 * t ** 3 + 3 * t ** 2) * c[i + 1] + (t ** 3 - t ** 2) * h * m[i + 1]
def ring(a, y, grow=0.):
    """the point of his trunk at angle a (degrees, from ahead toward his left) and height y, `grow` outside it: Blender's axes"""
    a = np.radians(np.asarray(a, float)); y = np.asarray(y, float); a, y, gr = np.broadcast_arrays(a, y, np.asarray(grow, float)); rx, rz, z, n = (_cr(y, c) for c in _c); rx = rx + gr; rz = rz + gr
    s, c = np.sin(a), np.cos(a); r = (np.abs(s) ** n + np.abs(c) ** n) ** (-1 / n)
    return np.stack([s * r * rx, -(z + c * r * rz), y], -1)
def gridfaces(nu, nv, closed=False, skip=None):
    """nu columns, nv rows of points -> quads, outward when u goes to his left round him and v goes down"""
    f = []
    for j in range(nv - 1):
        for i in range(nu if closed else nu - 1):
            a, b = j * nu + i, j * nu + (i + 1) % nu
            if skip and skip(i, j): continue
            f.append((a, a + nu, b + nu, b))
    return f
