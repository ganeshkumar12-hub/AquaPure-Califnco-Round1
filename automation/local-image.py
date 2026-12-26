"""Optional zero-API-cost image generation service. Run locally; first model download is large."""
from http.server import BaseHTTPRequestHandler, HTTPServer
from io import BytesIO
import json, os
import torch
from diffusers import AutoPipelineForText2Image
device = "cuda" if torch.cuda.is_available() else "cpu"
model = os.environ.get("LOCAL_DIFFUSION_MODEL", "stabilityai/sd-turbo")
pipe = AutoPipelineForText2Image.from_pretrained(model, torch_dtype=torch.float16 if device == "cuda" else torch.float32).to(device)
class Handler(BaseHTTPRequestHandler):
    def do_POST(self):
        if self.path != "/generate":
            self.send_error(404); return
        try:
            size = int(self.headers.get("Content-Length", "0"))
            if size > 10000: self.send_error(413); return
            prompt = json.loads(self.rfile.read(size))["prompt"]
            image = pipe(prompt=prompt, num_inference_steps=4, guidance_scale=0.0, width=512, height=512).images[0]
            out = BytesIO(); image.save(out, format="JPEG", quality=95)
            self.send_response(200); self.send_header("Content-Type", "image/jpeg"); self.end_headers(); self.wfile.write(out.getvalue())
        except Exception as exc:
            print(type(exc).__name__); self.send_error(500)
HTTPServer((os.environ.get("LOCAL_BIND", "127.0.0.1"), 7861), Handler).serve_forever()
