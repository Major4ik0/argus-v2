import socket
with socket.socket(socket.AF_INET, socket.SOCK_DGRAM) as sock:
    sock.settimeout(3)
    sock.connect((socket.gethostbyname(socket.gethostname()), 27017))
    sock.send(bytes.fromhex("ffffffff54") + b"Source Engine Query\0")
    data = sock.recv(4096)
    if data[:6] != bytes.fromhex("ffffffff4930") or data[6:].split(b"\0")[1:3] != [b"zm_dust2_final", b"cstrike"]:
        raise SystemExit(1)
