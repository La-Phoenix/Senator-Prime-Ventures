"use client";
/* eslint-disable @next/next/no-img-element */
import { useState } from "react";
import { sized } from "@/lib/media";

export function Gallery({ name, images, video, autoPlay = true }: { name: string; images: string[]; video: string | null; autoPlay?: boolean }) {
  const [at, setAt] = useState(0);
  const showVideo = !!video && at === images.length;
  return (
    <div className="stack">
      <div className="viewer">
        {showVideo ? <video src={video} controls autoPlay={autoPlay} muted playsInline poster={images[0] && sized(images[0], 1200)} />
          : <img key={at} src={sized(images[at], 1200)} alt={`${name}, photo ${at + 1}`} fetchPriority="high" />}
      </div>
      <div className="thumbs">
        {images.map((url, i) => <button key={url} type="button" aria-pressed={i === at} aria-label={`Photo ${i + 1}`} onClick={() => setAt(i)}><img src={sized(url, 200)} alt="" /></button>)}
        {video && <button type="button" className="play" aria-pressed={showVideo} aria-label="Play product video" onClick={() => setAt(images.length)}><img src={sized(images[0], 200)} alt="" /><span>▶ Video</span></button>}
      </div>
    </div>
  );
}
