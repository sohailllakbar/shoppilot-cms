"use client";

import { readShopVideo } from "@shoppilot/shared";
import { useState } from "react";
import { ProductPhoto, ProductPicker, type PickedProduct } from "../../../../../components/ProductPicker";
import { Input, RowButton } from "../../../../../components/simpleForm";
import { Panel } from "../../../../../dashboard/Panel";
import { productsIn, ShopBlockPage } from "../ShopBlockPage";

const mostVideos = 12;

type Video = { url: string; product: PickedProduct | null };

const linkProblem = (link: string) => {
  if (!link.trim() || readShopVideo(link)) return "";
  if (/^https:\/\/(vm|vt)\.tiktok\.com|tiktok\.com\/t\//i.test(link.trim())) return "This is a short TikTok link. Open it in your browser, then copy the long link from the top. It has /video/ in it.";
  return "This link does not work here. Open the video on YouTube, TikTok or Instagram, press Share, and copy the link.";
};

const problemOf = ({ videos }: { videos: Video[] }) => {
  if (!videos.length) return "Please add a video.";
  const at = videos.findIndex((video) => !readShopVideo(video.url) || !video.product);
  if (at < 0) return "";
  return readShopVideo(videos[at]!.url) ? `Please choose the product for video ${at + 1}.` : `Please check the link of video ${at + 1}.`;
};

export default function WatchAndShopPage() {
  return (
    <ShopBlockPage<{ videos: Video[] }>
      type="shop_videos"
      standardTitle="Watch & Shop"
      place={55}
      empty={{ videos: [{ url: "", product: null }] }}
      read={(section) => {
        const products = productsIn(section);
        const saved = Array.isArray(section.settings.videos) ? (section.settings.videos as Array<{ url?: unknown; product?: unknown } | null>) : [];
        return { videos: saved.map((video) => ({ url: typeof video?.url === "string" ? video.url : "", product: products.find(({ _id }) => _id === video?.product) ?? null })) };
      }}
      write={({ videos }) => {
        const complete = videos.flatMap(({ url, product }) => (product ? [{ url: url.trim(), product: product._id }] : []));
        return { linkedProducts: [...new Set(complete.map(({ product }) => product))], settings: { videos: complete } };
      }}
      problemOf={problemOf}
    >
      {({ videos }, change) => (
        <Panel title="Videos" hint="Put the video on YouTube, TikTok or Instagram first. Then copy its link here. Tall phone videos look best.">
          <ol className="divide-y divide-zinc-800">
            {videos.map((video, index) => (
              <VideoRow
                key={index}
                number={index + 1}
                video={video}
                onChange={(next) => change({ videos: videos.map((item, at) => (at === index ? { ...item, ...next } : item)) })}
                onRemove={() => change({ videos: videos.filter((_, at) => at !== index) })}
              />
            ))}
          </ol>
          <div className="border-t border-zinc-800 p-4 sm:p-5">
            {videos.length < mostVideos ? <RowButton onClick={() => change({ videos: [...videos, { url: "", product: null }] })}>Add a video</RowButton> : <p className="text-sm text-zinc-400">You have {mostVideos} videos. That is the most.</p>}
          </div>
        </Panel>
      )}
    </ShopBlockPage>
  );
}

function VideoRow({ number, video, onChange, onRemove }: { number: number; video: Video; onChange: (next: Partial<Video>) => void; onRemove: () => void }) {
  const [isPlaying, setIsPlaying] = useState(false);
  const player = readShopVideo(video.url);
  const problem = linkProblem(video.url);

  return (
    <li className="space-y-4 p-4 sm:p-5">
      <h3 className="font-semibold text-strong">Video {number}</h3>
      <div>
        <Input label="Link of the video" placeholder="https://" value={video.url} onChange={(url) => {
          setIsPlaying(false);
          onChange({ url });
        }} />
        {problem ? <p role="alert" className="mt-2 text-sm leading-6 text-amber-300">{problem}</p> : null}
      </div>
      {player && isPlaying ? (
        <div className="aspect-[9/16] w-full max-w-[260px] overflow-hidden rounded-xl bg-black">
          {player.kind === "file" ? <video src={player.src} controls autoPlay playsInline className="h-full w-full" /> : <iframe src={player.src} title={`Video ${number}`} allow="autoplay; encrypted-media; fullscreen" referrerPolicy="strict-origin-when-cross-origin" className="h-full w-full border-0" />}
        </div>
      ) : null}
      {video.product ? (
        <div className="flex items-center gap-3 rounded-2xl border border-zinc-800 p-3">
          <ProductPhoto product={video.product} />
          <span className="min-w-0 flex-1">
            <span className="line-clamp-2 break-words text-sm font-semibold text-strong">{video.product.name}</span>
            {video.product.isActive === false ? <span className="text-sm text-amber-300">Hidden in your store, so this video is not shown</span> : null}
          </span>
          <RowButton onClick={() => onChange({ product: null })}>Change</RowButton>
        </div>
      ) : (
        <div>
          <p className="mb-2 text-sm font-semibold text-zinc-300">The product in this video</p>
          <ProductPicker label={`Product for video ${number}`} chosenIds={[]} onPick={({ _id, name, images, isActive }) => onChange({ product: { _id, name, images, isActive } })} />
        </div>
      )}
      <div className="flex flex-wrap gap-2">
        {player ? <RowButton onClick={() => setIsPlaying(!isPlaying)}>{isPlaying ? "Close the video" : "Play it here"}</RowButton> : null}
        <RowButton danger onClick={onRemove}>Remove this video</RowButton>
      </div>
    </li>
  );
}
