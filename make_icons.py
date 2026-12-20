import struct, zlib

def make_png(path, size):
    raw = bytearray()
    c = size // 2
    r_out = int(size * 0.30)
    r_in = int(size * 0.22)
    r_dot = int(size * 0.06)
    for y in range(size):
        raw.append(0)
        dy = y - c
        for x in range(size):
            dx = x - c
            d2 = dx * dx + dy * dy
            if (r_in * r_in <= d2 <= r_out * r_out) or (d2 <= r_dot * r_dot):
                raw.extend((248, 248, 250))
            else:
                raw.extend((5, 5, 6))

    def chunk(tag, data):
        crc = zlib.crc32(tag + data) & 0xffffffff
        return struct.pack('>I', len(data)) + tag + data + struct.pack('>I', crc)

    ihdr = struct.pack('>IIBBBBB', size, size, 8, 2, 0, 0, 0)
    idat = zlib.compress(bytes(raw), 9)
    png = b'\x89PNG\r\n\x1a\n' + chunk(b'IHDR', ihdr) + chunk(b'IDAT', idat) + chunk(b'IEND', b'')
    with open(path, 'wb') as f:
        f.write(png)

make_png('icon-192.png', 192)
make_png('icon-512.png', 512)
print('Simgeler hazir: icon-192.png ve icon-512.png')
