#!/usr/bin/env python3
"""Serve both compiled demos on one origin without application APIs."""
import argparse
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
import sys

ROOT = Path(__file__).resolve().parents[1]
class Handler(SimpleHTTPRequestHandler):
    def do_GET(self):
        if self.path == "/":
            self.send_response(302)
            self.send_header("Location", "/desktop/")
            self.end_headers()
            return
        super().do_GET()
    def end_headers(self):
        self.send_header("Cache-Control", "no-cache")
        super().end_headers()

def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--host", default="0.0.0.0")
    parser.add_argument("--port", type=int, default=3004)
    args = parser.parse_args()
    static = ROOT / "dist"
    for name in ("desktop", "mobile"):
        if not (static / name / "index.html").is_file():
            parser.error("build first: missing dist/" + name + "/index.html")
    try:
        server = ThreadingHTTPServer((args.host, args.port), partial(Handler, directory=str(static)))
    except OSError as error:
        print("Cannot listen on requested address: " + str(error), file=sys.stderr)
        return 1
    print(f"Team Harness static preview: http://{args.host}:{args.port}/desktop/ and /mobile/", flush=True)
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        pass
    finally:
        server.server_close()
    return 0

if __name__ == "__main__":
    sys.exit(main())

