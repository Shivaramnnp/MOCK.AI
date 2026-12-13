from flask import Flask, request, jsonify
from urllib.parse import urlparse, parse_qs
import re
import os
import urllib.request
import json as jsonlib

# Install required packages:
# pip install supadata youtube-transcript-api flask

app = Flask(__name__)

ALLOWED_YOUTUBE_HOSTS = {
    'youtube.com',
    'www.youtube.com',
    'm.youtube.com',
    'music.youtube.com',
    'youtu.be',
    'www.youtu.be',
}

ALLOWED_CORS_ORIGINS = {
    o.strip()
    for o in os.environ.get(
        'ALLOWED_CORS_ORIGINS',
        'http://localhost:3000,http://127.0.0.1:3000,http://localhost:5173,http://127.0.0.1:5173'
    ).split(',')
    if o.strip()
}


@app.after_request
def add_cors_headers(response):
    origin = request.headers.get('Origin')
    if origin and origin in ALLOWED_CORS_ORIGINS:
        response.headers['Access-Control-Allow-Origin'] = origin
        response.headers['Vary'] = 'Origin'
        response.headers['Access-Control-Allow-Methods'] = 'GET, OPTIONS'
        response.headers['Access-Control-Allow-Headers'] = 'Content-Type'
    return response


def extract_video_id(url):
    if not url or not isinstance(url, str):
        return None
    raw = url.strip()
    if re.fullmatch(r'[0-9A-Za-z_-]{11}', raw):
        return raw
    if not re.match(r'^https?://', raw, re.IGNORECASE):
        raw = f'https://{raw}'
    try:
        parsed = urlparse(raw)
    except Exception:
        return None
    host = (parsed.hostname or '').lower()
    if host not in ALLOWED_YOUTUBE_HOSTS and not host.endswith('.youtube.com'):
        return None
    if host in ('youtu.be', 'www.youtu.be'):
        vid = parsed.path.lstrip('/').split('/')[0]
        return vid if re.fullmatch(r'[0-9A-Za-z_-]{11}', vid) else None
    v_vals = parse_qs(parsed.query).get('v')
    if v_vals and re.fullmatch(r'[0-9A-Za-z_-]{11}', v_vals[0]):
        return v_vals[0]
    m = re.match(r'^/(?:shorts|embed|v|live)/([0-9A-Za-z_-]{11})(?:[/?#]|$)', parsed.path)
    return m.group(1) if m else None


def _extract_snippet_text(entry):
    if isinstance(entry, dict):
        return str(entry.get('text', '')).strip()
    return str(getattr(entry, 'text', '')).strip()

def get_title(video_id):
    try:
        oembed_url = f"https://www.youtube.com/oembed?url=https://www.youtube.com/watch?v={video_id}&format=json"
        with urllib.request.urlopen(oembed_url, timeout=5) as response:
            data = jsonlib.loads(response.read())
            return data.get('title', f'YouTube Video ({video_id})')
    except Exception:
        return f'YouTube Video ({video_id})'

@app.route('/health')
def health():
    return jsonify({"status": "ok"})

@app.route('/transcript')
def get_transcript():
    video_url = request.args.get('url', '')
    if not video_url:
        return jsonify({"error": "no_url", "message": "No URL provided"}), 400

    video_id = extract_video_id(video_url)
    if not video_id:
        return jsonify({
            "error": "invalid_url",
            "message": "Invalid YouTube URL."
        }), 400

    canonical_video_url = f"https://www.youtube.com/watch?v={video_id}"
    print(f"Fetching transcript for video_id: {video_id}")

    # ─── Method 1: Supadata.ai (Primary) ───────────────────────────────────
    supadata_key = os.environ.get('SUPADATA_API_KEY', '')
    if supadata_key:
        try:
            from supadata import Supadata
            client = Supadata(api_key=supadata_key)
            # Use canonicalized safe YouTube URL (prevents forwarding arbitrary URLs)
            transcript = client.transcript(url=canonical_video_url, text=True)
            content = transcript.content if hasattr(transcript, 'content') else None
            if content and isinstance(content, str) and content.strip():
                print(f"✅ Supadata success: {len(content)} chars")
                return jsonify({
                    "transcript": content.strip(),
                    "title": get_title(video_id),
                    "language": getattr(transcript, 'lang', 'en'),
                    "source": "supadata"
                })
        except Exception as e:
            print(f"Supadata error: {e}")

    # ─── Method 2: youtube-transcript-api (Fallback) ───────────────────────
    try:
        from youtube_transcript_api import YouTubeTranscriptApi
        
        full_text = None
        lang_used = None
        ytt_client = YouTubeTranscriptApi()

        try:
            # Support youtube-transcript-api v1+ instance .fetch() and v0.x static .get_transcript()
            if hasattr(ytt_client, 'fetch'):
                fetched = ytt_client.fetch(video_id)
                data = fetched.snippets if hasattr(fetched, 'snippets') else fetched
                lang_used = getattr(fetched, 'language_code', None) or 'en'
            else:
                data = YouTubeTranscriptApi.get_transcript(video_id)
                lang_used = 'en'
            full_text = " ".join([txt for txt in (_extract_snippet_text(entry) for entry in data) if txt])
            print(f"Standard fetch success: {len(full_text)} chars")
        except Exception as e1:
            print(f"Standard fetch failed: {e1}, trying alternative languages...")
            try:
                if hasattr(ytt_client, 'list'):
                    transcript_list = ytt_client.list(video_id)
                elif hasattr(YouTubeTranscriptApi, 'list_transcripts'):
                    transcript_list = YouTubeTranscriptApi.list_transcripts(video_id)
                else:
                    transcript_list = None
                if transcript_list is not None:
                    found = next(iter(transcript_list))
                    fetched = found.fetch()
                    entries = fetched.snippets if hasattr(fetched, 'snippets') else fetched
                    full_text = " ".join([txt for txt in (_extract_snippet_text(entry) for entry in entries) if txt])
                    lang_used = getattr(found, 'language_code', None) or 'en'
                    print(f"Alternative fetch success: {len(full_text)} chars, lang={lang_used}")
            except Exception as e2:
                print(f"Alternative fetch also failed: {e2}")

        if full_text and full_text.strip():
            return jsonify({
                "transcript": full_text.strip(),
                "title": get_title(video_id),
                "language": lang_used or "en",
                "chars": len(full_text),
                "source": "youtube-transcript-api"
            })

    except Exception as e:
        print(f"Method 2 critical exception: {e}")

    # ─── All methods failed ──────────────────────────────────────────────────
    return jsonify({
        "error": "no_captions",
        "message": "Could not fetch transcript. Try a video with English captions like Khan Academy or TED Talks."
    }), 400

if __name__ == '__main__':
    port = int(os.environ.get('PORT', 5002))
    app.run(debug=False, host='0.0.0.0', port=port)
