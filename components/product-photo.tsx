"use client";

import { useState } from "react";
import { category } from "@/lib/catalog";

export function ProductPhoto({hs}: {hs: string}) {
  const product = category(hs);
  const [loaded, setLoaded] = useState("");
  const ready = Boolean(product && product.url === loaded);

  return <div className="product-photo">
    {!ready && <span>{product?.name ?? "Trade goods"}</span>}
    {product && <>
      {/* Keep the labelled gradient visible until the remote image has loaded. */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        ref={image => {
          if (image?.complete && image.naturalWidth) setLoaded(product.url);
        }}
        src={product.url}
        alt={product.name}
        loading="lazy"
        style={{visibility: ready ? "visible" : "hidden"}}
        onLoad={() => setLoaded(product.url)}
        onError={() => setLoaded("")}
      />
      {ready && <small>{product.name}</small>}
    </>}
  </div>;
}
