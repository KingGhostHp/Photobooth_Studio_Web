// Shared by the HTML build and client-side navigation.
export const origin = "https://aura-studio-lemon.vercel.app";
export const pages = {
  "/": {
    label: "Trang chủ",
    title: "Aura Studio | Chụp ảnh, thuê trang phục và Photobooth",
    description: "Chọn trang phục, khám phá các gói chụp ảnh và đặt lịch Photobooth tại Aura Studio. Xem lookbook, kiểm tra lịch trống và giữ chỗ trực tuyến.",
  },
  "/costumes": {
    label: "Trang phục",
    title: "Thuê trang phục chụp ảnh, cổ phục và áo dài | Aura Studio",
    description: "Khám phá tủ đồ Aura Studio từ cổ phục, áo dài đến vest và đầm dạ hội. Lọc theo kích cỡ, xem giá thuê và chọn ngày nhận trang phục.",
  },
  "/packages": {
    label: "Gói chụp",
    title: "Gói chụp ảnh studio và dịch vụ đi kèm | Aura Studio",
    description: "So sánh các gói chụp tại Aura Studio, chọn số người và dịch vụ đi kèm. Xem chi phí, khoản giữ chỗ và lịch trống trước khi đặt.",
  },
  "/photobooth": {
    label: "Photobooth",
    title: "Chọn concept và đặt lịch Photobooth | Aura Studio",
    description: "Xem trước các concept Photobooth của Aura Studio, chọn khung hình yêu thích, kiểm tra ngày giờ còn trống và đặt lịch chụp.",
  },
  "/lookbook": {
    label: "Lookbook",
    title: "Lookbook ảnh và ý tưởng trang phục | Aura Studio",
    description: "Tìm cảm hứng cho buổi chụp qua bộ ảnh của Aura Studio. Khám phá cách phối trang phục, tạo dáng và chọn phong cách phù hợp với bạn.",
  },
  "/lookup": {
    title: "Tra cứu lịch hẹn | Aura Studio",
    description: "Tra cứu thông tin lịch hẹn tại Aura Studio bằng mã đơn và số điện thoại đặt lịch.",
    private: true,
  },
  "/admin": {
    title: "Quản trị | Aura Studio",
    description: "Khu vực quản trị của Aura Studio.",
    private: true,
  },
};

export const publicPages = Object.entries(pages).filter(([, page]) => !page.private);

export function metadata(path) {
  const page = pages[path] ?? { title: "Không tìm thấy trang | Aura Studio", description: "", private: true };
  const url = origin + (pages[path] ? path : "/");
  const { title, description } = page;
  const image = origin + "/brand/aura-studio.jpg";
  const alt = "Máy ảnh Aura Studio với cuộn phim chân dung và trang phục";
  const tags = {
    description,
    robots: page.private ? "noindex, nofollow" : "index, follow, max-image-preview:large",
    "og:site_name": "Aura Studio",
    "og:type": "website",
    "og:locale": "vi_VN",
    "og:title": title,
    "og:description": description,
    "og:url": url,
    "og:image": image,
    "og:image:width": "1200",
    "og:image:height": "630",
    "og:image:alt": alt,
    "twitter:card": "summary_large_image",
    "twitter:title": title,
    "twitter:description": description,
    "twitter:image": image,
    "twitter:image:alt": alt,
  };
  const site = origin + "/#website";
  const studio = origin + "/#studio";
  const schema = page.private ? null : {
    "@context": "https://schema.org",
    "@graph": [
      { "@type": "Organization", "@id": studio, name: "Aura Studio", url: origin + "/", logo: origin + "/apple-touch-icon.png" },
      { "@type": "WebSite", "@id": site, name: "Aura Studio", url: origin + "/", inLanguage: "vi", publisher: { "@id": studio } },
      { "@type": "WebPage", url, name: title, description, inLanguage: "vi", isPartOf: { "@id": site }, image },
    ],
  };
  return { title, url, tags, schema };
}

export function updateMetadata(path) {
  const { title, url, tags, schema } = metadata(path);
  document.title = title;
  document.querySelector('link[rel="canonical"]').href = url;
  for (const [key, value] of Object.entries(tags)) {
    document.querySelector(`meta[${key.startsWith("og:") ? "property" : "name"}="${key}"]`).content = value;
  }
  const data = document.getElementById("aura-schema");
  if (!schema) return data?.remove();
  const script = data ?? document.createElement("script");
  script.id = "aura-schema";
  script.type = "application/ld+json";
  script.textContent = JSON.stringify(schema);
  if (!data) document.head.append(script);
}
