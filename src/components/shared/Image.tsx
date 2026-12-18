import React from 'react';

export interface ImageProps extends Omit<React.ImgHTMLAttributes<HTMLImageElement>, 'src'> {
  src: string;
  alt: string;
  fill?: boolean;
  priority?: boolean;
  unoptimized?: boolean;
  quality?: number;
  placeholder?: string;
  blurDataURL?: string;
}

export const Image = React.forwardRef<HTMLImageElement, ImageProps>(
  (
    {
      src,
      alt,
      fill = false,
      priority = false,
      unoptimized: _unoptimized,
      quality: _quality,
      placeholder: _placeholder,
      blurDataURL: _blurDataURL,
      className = '',
      style,
      loading,
      decoding,
      fetchPriority,
      ...rest
    },
    ref
  ) => {
    const fillStyle: React.CSSProperties | undefined = fill
      ? {
          position: 'absolute',
          inset: 0,
          width: '100%',
          height: '100%',
          ...style,
        }
      : style;

    return (
      <img
        ref={ref}
        src={src}
        alt={alt}
        loading={priority ? 'eager' : loading ?? 'lazy'}
        decoding={priority ? 'sync' : decoding ?? 'async'}
        fetchPriority={priority ? 'high' : fetchPriority}
        className={className}
        style={fillStyle}
        {...rest}
      />
    );
  }
);

Image.displayName = 'Image';

export default Image;
