# Automated daily Instagram publication

## Design
At 09:00 Asia/Kolkata every day, n8n calls the local worker. The worker deterministically chooses one of the 60 products based on the date, requests a Gemini caption with hashtags, generates a new product image using the configured AI model, uploads its actual bytes to Cloudinary, creates a container in Instagram and publishes it. Each day's generated caption, image URL, container ID and published media ID are persisted under the Docker volume. Re-running a successful day skips publication. The workflow throws real failures rather than faking an Instagram post.

> No manual action is needed for scheduled runs while the machine and containers are running, but setup, initial authorization and token renewal must be done by the account owner.

## Configure providers
1. Gemini API: get a key from Google AI Studio, verify availability in your region and choose an active free-tier caption-capable model. Set `GEMINI_API_KEY` and `GEMINI_MODEL`.
2. Hugging Face Inference Providers: create fine-grained user token with Inference Providers permission. Set `HF_TOKEN`, `HF_MODEL`, `HF_PROVIDER`. The model/provider must support text-to-image; use auto if supported. **Do not enable paid billing**. Current free credits may be insufficient; this is not an unlimited free service. See <https://huggingface.co/docs/inference-providers/guides/text-to-image>.
3. Optional no paid API alternative (runs on your computer): use the included `local-image.py` service with Diffusers and a compatible locally runnable model. Check the model license for your intended use; model downloads and CPU generation can be slow. Create a Python virtualenv, install `torch diffusers transformers accelerate safetensors pillow`, then run `python local-image.py`. For Docker to reach the host, bind the local service to an address accessible only from the Docker host/private network (set `LOCAL_BIND` as needed), do not expose it to the public internet. Set `IMAGE_PROVIDER=local` and `LOCAL_IMAGE_URL=http://host.docker.internal:7861/generate`. Neither method has a fake image fallback.
4. Cloudinary: create a free account, retrieve its cloud name, API key and secret. The worker signs upload requests, stores a JPEG public URL and uses it for Instagram. Do not use an unrestricted unsigned preset.
5. Instagram: configure a Meta app and professional Instagram account you own. For the newer Instagram Login route, use Instagram API with Instagram Login, grant `instagram_business_basic` and `instagram_business_content_publishing`, complete app/tester requirements and obtain an authorized token and Instagram account ID. Set `META_GRAPH_BASE=https://graph.instagram.com`, a currently supported API version, `IG_USER_ID`, `IG_ACCESS_TOKEN`. If using Facebook Login instead, use its corresponding graph.facebook.com host and scopes from Meta's current documentation. Tokens are temporary; refresh as required. Content publishing permissions and account approval are mandatory. Do not use personal or third-party account credentials without authorization.
6. Keep `PUBLISH_ENABLED=false` initially. A run generates caption and image but cannot claim Instagram posting. Set true and restart only when the test account is ready.

## Run n8n
```powershell
cd automation
Copy-Item .env.example .env
# Fill all required settings with your own credentials, including a strong AUTOMATION_KEY.
docker compose up -d --build
```
Open <http://localhost:5678> and configure the local n8n owner account. Import `workflow.json` from file. Open the HTTP Request node and confirm the URL and header expression are set. Execute the manual trigger once to validate the real AI/Cloudinary pipeline. Change `PUBLISH_ENABLED=true` only when ready, then `docker compose up -d`. Run once on your authorized test account or temporarily set the cron to the next minute for a genuine scheduled rehearsal, then restore `0 9 * * *` and activate/publish the workflow.

The n8n workflow uses a shared worker key from the local environment; n8n is bound to localhost. Do not expose n8n or the worker publicly without appropriate security.

## Demonstrate
- Show activated Schedule Trigger (9 AM IST), the saved scheduled execution and its actual output.
- Open Instagram and show the matching published AI image and caption with hashtags.
- Confirm `status: published`, `productId`, `imageUrl`, `mediaId`, and optional `permalink`.
- If automation has no actual published post yet, do not submit as completed; fix credentials, eligibility, quotas, or provider errors first.

## Cost control
Use n8n self-hosted Docker and available free quotas only. If the suggested hosted image free tier is unavailable, the included local inference alternative avoids paid image requests (requires adequate compute/model download). Meta permissions and any account restrictions still apply. No WhatsApp automation is included; that bonus is optional.

Official references:
- n8n Schedule Trigger: <https://docs.n8n.io/integrations/builtin/core-nodes/n8n-nodes-base.scheduletrigger/>
- Hugging Face image guide: <https://huggingface.co/docs/inference-providers/guides/text-to-image>
- Meta Instagram platform: <https://developers.facebook.com/docs/instagram-platform/>
