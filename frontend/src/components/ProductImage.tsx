import { useState } from 'react';
import type { ImgHTMLAttributes } from 'react';

/** Keep missing supplier photography from breaking a shopping surface. */
export default function ProductImage({src,alt,...props}: ImgHTMLAttributes<HTMLImageElement>) {
  const [failed,setFailed] = useState<string | null>(null);
  return <img {...props} src={src && failed !== src ? src : '/product-placeholder.svg'} alt={alt} onError={()=>setFailed(src || '')}/>;
}
