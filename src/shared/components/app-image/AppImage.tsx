import React from "react";

interface AppImageProps extends React.ComponentProps<"img"> {
  src: string;
  alt: string;
}

const RASTER_EXTENSIONS = new Set([
  ".jpg",
  ".jpeg",
  ".png",
  ".webp",
  ".avif",
  ".gif",
]);

function mapProdImagePath(rawSrc: string): string {
  // 1. Картинка з компонента: .../components/<Name>/images/<path> -> /images/<name>/<path>
  const compMatch = rawSrc.match(/(?:^|\/)components\/([^/]+)\/images\/(.+)/i);
  if (compMatch?.[1] && compMatch[2]) {
    const [, compName, filePath] = compMatch;
    return `/images/${compName.toLowerCase()}/${filePath}`;
  }

  // 2. Глобальна картинка з assets/images/... -> /images/...
  const globalMatch = rawSrc.match(/(?:^|\/)assets\/images\/(?:src\/)?(.+)/i);
  if (globalMatch?.[1]) {
    const [, filePath] = globalMatch;
    return `/images/${filePath}`;
  }

  return rawSrc;
}

function ensureRootOrProtocol(path: string): string {
  if (!path) {
    return "";
  }

  if (
    path.startsWith("/") ||
    path.startsWith("http://") ||
    path.startsWith("https://") ||
    path.startsWith("data:") ||
    path.startsWith("blob:")
  ) {
    return path;
  }

  return `/${path}`;
}

function parseLocalAssetPath(
  src: string
): { basePath: string; ext: string; suffix: string } | null {
  if (
    src.startsWith("data:") ||
    src.startsWith("blob:") ||
    src.startsWith("http://") ||
    src.startsWith("https://")
  ) {
    return null;
  }

  const hashIndex = src.indexOf("#");
  const withoutHash = hashIndex >= 0 ? src.slice(0, hashIndex) : src;
  const hashSuffix = hashIndex >= 0 ? src.slice(hashIndex) : "";

  const queryIndex = withoutHash.indexOf("?");
  const cleanPath = queryIndex >= 0 ? withoutHash.slice(0, queryIndex) : withoutHash;
  const querySuffix = queryIndex >= 0 ? withoutHash.slice(queryIndex) : "";

  const lastSlash = cleanPath.lastIndexOf("/");
  const lastDot = cleanPath.lastIndexOf(".");

  if (lastDot <= lastSlash || lastDot === -1) {
    return null;
  }

  return {
    basePath: cleanPath.slice(0, lastDot),
    ext: cleanPath.slice(lastDot).toLowerCase(),
    suffix: `${querySuffix}${hashSuffix}`,
  };
}

export const AppImage: React.FC<AppImageProps> = ({
                                                    src,
                                                    alt,
                                                    className,
                                                    loading,
                                                    ...props
                                                  }) => {
  const trimmedSrc = src.trim();
  const mappedSrc = import.meta.env.DEV ? trimmedSrc : mapProdImagePath(trimmedSrc);
  const finalSrc = ensureRootOrProtocol(mappedSrc);

  if (import.meta.env.DEV) {
    return (
      <img
        src={finalSrc}
        alt={alt}
        className={className}
        loading={loading}
        {...props}
      />
    );
  }

  const parsedAsset = parseLocalAssetPath(finalSrc);
  const isConvertibleRaster =
    parsedAsset !== null && RASTER_EXTENSIONS.has(parsedAsset.ext);

  if (!isConvertibleRaster || !parsedAsset) {
    return (
      <img
        src={finalSrc}
        alt={alt}
        className={className}
        loading={loading ?? "lazy"}
        {...props}
      />
    );
  }

  const { basePath, suffix } = parsedAsset;

  return (
    <picture className={className}>
      <source srcSet={`${basePath}.avif${suffix}`} type="image/avif" />
      <source srcSet={`${basePath}.webp${suffix}`} type="image/webp" />
      <img src={finalSrc} alt={alt} loading={loading ?? "lazy"} {...props} />
    </picture>
  );
};
