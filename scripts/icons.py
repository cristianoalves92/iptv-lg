import struct, zlib, pathlib
def chunk(tag, data):
    return struct.pack('>I',len(data))+tag+data+struct.pack('>I',zlib.crc32(tag+data))
for size,name in [(80,'icon'),(130,'largeIcon')]:
    raw=bytearray()
    for y in range(size):
        raw.append(0)
        for x in range(size):
            r=((x+.5-size/2)**2+(y+.5-size/2)**2)**.5/size
            raw.extend((116,241,203) if r<.12 or .23<r<.31 else (8,28,27))
    pathlib.Path('src/'+name+'.png').write_bytes(b'\x89PNG\r\n\x1a\n'+chunk(b'IHDR',struct.pack('>IIBBBBB',size,size,8,2,0,0,0))+chunk(b'IDAT',zlib.compress(raw))+chunk(b'IEND',b''))
