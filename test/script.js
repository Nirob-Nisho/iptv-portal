// Nirob TV: এখানে কেবল নিজের বৈধ/অনুমোদিত স্ট্রিম URL যোগ করুন।
const CHANNELS = [
  // উদাহরণ:
  // { name: "আমার টিভি", category: "বাংলাদেশ", logoText: "AT", streamUrl: "https://example.com/authorized/live.m3u8" },
];

const video = document.getElementById("video");
const emptyState = document.getElementById("emptyState");
const channelList = document.getElementById("channelList");
const categoriesEl = document.getElementById("categories");
const searchInput = document.getElementById("searchInput");
const nowTitle = document.getElementById("nowTitle");
const selectedName = document.getElementById("selectedName");
const playerStatus = document.getElementById("playerStatus");
const notice = document.getElementById("notice");
let activeCategory = "সব";
let activeChannel = null;
let hls = null;

const categories = ["সব", ...new Set(CHANNELS.map(c => c.category).filter(Boolean))];
document.getElementById("year").textContent = new Date().getFullYear();
document.getElementById("channelCount").textContent = CHANNELS.length;

function renderCategories() {
  categoriesEl.innerHTML = "";
  categories.forEach(category => {
    const button = document.createElement("button");
    button.className = "category" + (category === activeCategory ? " active" : "");
    button.textContent = category;
    button.type = "button";
    button.addEventListener("click", () => {
      activeCategory = category;
      renderCategories();
      renderChannels();
    });
    categoriesEl.appendChild(button);
  });
}

function renderChannels() {
  const query = searchInput.value.trim().toLocaleLowerCase();
  const filtered = CHANNELS.filter(channel =>
    (activeCategory === "সব" || channel.category === activeCategory) &&
    channel.name.toLocaleLowerCase().includes(query)
  );
  channelList.innerHTML = "";
  if (!filtered.length) {
    const empty = document.createElement("div");
    empty.className = "empty-list";
    empty.textContent = CHANNELS.length
      ? "এই নামে কোনো চ্যানেল পাওয়া যায়নি।"
      : "এখনো কোনো চ্যানেল যোগ করা হয়নি। script.js ফাইলে CHANNELS তালিকায় চ্যানেল যোগ করুন।";
    channelList.appendChild(empty);
    return;
  }
  filtered.forEach(channel => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "channel" + (activeChannel?.name === channel.name ? " active" : "");
    const logo = document.createElement("span");
    logo.className = "channel-logo";
    logo.textContent = channel.logoText || channel.name.slice(0, 2).toUpperCase();
    const info = document.createElement("span");
    info.className = "channel-info";
    const name = document.createElement("strong");
    name.textContent = channel.name;
    const cat = document.createElement("small");
    cat.textContent = channel.category || "অন্যান্য";
    info.append(name, cat);
    const live = document.createElement("span");
    live.className = "channel-live";
    live.textContent = "● LIVE";
    button.append(logo, info, live);
    button.addEventListener("click", () => playChannel(channel));
    channelList.appendChild(button);
  });
}

function playChannel(channel) {
  if (!channel.streamUrl || !/^https?:\/\//i.test(channel.streamUrl)) {
    notice.textContent = "এই চ্যানেলের বৈধ স্ট্রিম URL যোগ করা হয়নি। script.js ফাইলে streamUrl দিন।";
    playerStatus.textContent = "লিংক নেই";
    return;
  }
  activeChannel = channel;
  nowTitle.textContent = channel.name;
  selectedName.textContent = channel.name;
  playerStatus.textContent = "লোড হচ্ছে…";
  notice.textContent = "স্ট্রিম সংযোগ করার চেষ্টা চলছে…";
  emptyState.classList.add("hidden");
  if (hls) { hls.destroy(); hls = null; }
  video.pause();
  video.removeAttribute("src");
  video.load();

  const url = channel.streamUrl;
  if (video.canPlayType("application/vnd.apple.mpegurl")) {
    video.src = url;
    video.play().catch(() => {
      playerStatus.textContent = "প্লে চাপুন";
      notice.textContent = "ব্রাউজারের autoplay সীমাবদ্ধতার কারণে ভিডিও প্লে বাটনে চাপ দিন।";
    });
  } else if (window.Hls && Hls.isSupported()) {
    hls = new Hls({ enableWorker: true, lowLatencyMode: true });
    hls.loadSource(url);
    hls.attachMedia(video);
    hls.on(Hls.Events.MANIFEST_PARSED, () => {
      playerStatus.textContent = "সংযুক্ত";
      video.play().catch(() => { playerStatus.textContent = "প্লে চাপুন"; });
    });
    hls.on(Hls.Events.ERROR, (_event, data) => {
      if (data.fatal) {
        playerStatus.textContent = "স্ট্রিমে সমস্যা";
        notice.textContent = "চ্যানেলটি বন্ধ থাকতে পারে অথবা স্ট্রিম URL/CORS অনুমতি পরীক্ষা করুন।";
        hls.destroy();
        hls = null;
      }
    });
  } else {
    playerStatus.textContent = "অসমর্থিত";
    notice.textContent = "এই ব্রাউজারে HLS চালানো যাচ্ছে না। অন্য আধুনিক ব্রাউজার ব্যবহার করুন।";
  }
  renderChannels();
}

video.addEventListener("playing", () => {
  playerStatus.textContent = "চলছে";
  notice.textContent = "লাইভ স্ট্রিম চলছে।";
});
video.addEventListener("waiting", () => { playerStatus.textContent = "বাফারিং…"; });
video.addEventListener("error", () => {
  playerStatus.textContent = "প্লে করা যায়নি";
  notice.textContent = "স্ট্রিম URL, ইন্টারনেট সংযোগ এবং প্রদানকারীর অনুমতি পরীক্ষা করুন।";
});
searchInput.addEventListener("input", renderChannels);
document.getElementById("fullscreenBtn").addEventListener("click", async () => {
  const target = document.querySelector(".video-wrap");
  try {
    if (!document.fullscreenElement) await target.requestFullscreen();
    else await document.exitFullscreen();
  } catch (_) {
    notice.textContent = "এই ডিভাইসে ফুলস্ক্রিন চালু করা যায়নি।";
  }
});

renderCategories();
renderChannels();
