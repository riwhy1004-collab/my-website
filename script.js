// 심야괴담 — 이 브라우저(localStorage)에만 저장한다. 어디로도 보내지 않는다.
// 사용자가 쓴 글은 textContent로만 화면에 넣는다(글 속 코드가 실행되지 않도록).
"use strict";

const STORAGE_KEY = "simya-goedam";

// [예시] 처음 열었을 때와 '체험 데이터 지우기' 후에 보이는 이야기
const SAMPLE_STORIES = [
  {
    id: "sample-1",
    category: "괴담",
    title: "[예시] 복도 끝 방의 불",
    nickname: "[예시]",
    body: "[예시] 시골 할머니 댁 복도 끝에는 아무도 쓰지 않는 방이 하나 있었다.\n밤마다 그 방 문틈으로 희미한 불빛이 새어 나왔다.\n아침에 열어 보면 전등은 늘 꺼져 있었다.",
    scared: false,
    comments: [],
  },
  {
    id: "sample-2",
    category: "실화",
    title: "[예시] 새벽 세 시의 노크",
    nickname: "[예시]",
    body: "[예시] 새벽 세 시, 현관문을 두드리는 소리에 잠이 깼다.\n문 구멍으로 내다봤지만 복도에는 아무도 없었다.\n다시 누웠을 때, 이번에는 방문을 두드리는 소리가 났다.",
    scared: false,
    comments: [],
  },
  {
    id: "sample-3",
    category: "도시전설",
    title: "[예시] 막차 맨 뒷자리",
    nickname: "[예시]",
    body: "[예시] 막차 맨 뒷자리에는 앉지 말라는 이야기가 있다.\n종점에 도착해도 그 자리의 승객은 내리지 않는다고 한다.\n기사는 그 자리를 백미러로 보지 않는다.",
    scared: false,
    comments: [],
  },
];

let stories = load();
let currentCategory = "전체";

// ---------------------------------------------------------------- 저장
function load() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
    if (Array.isArray(saved)) return saved;
  } catch (error) {
    // 저장된 값이 망가졌거나 저장소를 쓸 수 없으면 예시 이야기로 시작한다
  }
  return copy(SAMPLE_STORIES);
}

function save() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(stories));
    return true;
  } catch (error) {
    return false;
  }
}

function copy(value) {
  return JSON.parse(JSON.stringify(value));
}

// ---------------------------------------------------------------- 화면 그리기
const listElement = document.getElementById("story-list");
const emptyMessage = document.getElementById("empty-message");

function make(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text != null) node.textContent = text;
  return node;
}

function formatDate(isoText) {
  return new Date(isoText).toLocaleDateString("ko-KR", { month: "long", day: "numeric" });
}

function renderList(openId) {
  const visible = stories.filter((s) => currentCategory === "전체" || s.category === currentCategory);
  listElement.replaceChildren(...visible.map((story) => renderStory(story, story.id === openId)));
  emptyMessage.hidden = visible.length > 0;
}

function renderStory(story, isOpen) {
  const item = make("li");
  const details = make("details", "story");
  details.open = isOpen;

  // 제목 줄 (누르면 펼쳐짐)
  const summary = make("summary");
  summary.append(make("span", "story-title", story.title));
  const meta = make("span", "story-meta");
  meta.append(make("span", "badge", story.category), make("span", null, story.nickname));
  if (story.createdAt) meta.append(make("span", null, formatDate(story.createdAt)));
  if (story.comments.length) meta.append(make("span", null, `댓글 ${story.comments.length}`));
  summary.append(meta);

  // 펼쳐지는 내용
  const content = make("div", "story-content");
  content.append(make("p", "story-body", story.body));

  const scareButton = make("button", "scare-button", story.scared ? "무서워요 ✓" : "무서워요");
  scareButton.type = "button";
  scareButton.setAttribute("aria-pressed", String(story.scared));
  scareButton.addEventListener("click", () => {
    story.scared = !story.scared;
    save();
    scareButton.textContent = story.scared ? "무서워요 ✓" : "무서워요";
    scareButton.setAttribute("aria-pressed", String(story.scared));
  });
  content.append(scareButton, renderComments(story));

  details.append(summary, content);
  item.append(details);
  return item;
}

function renderComments(story) {
  const box = make("div", "comments");
  box.append(make("p", "comments-title", `댓글 ${story.comments.length}`));

  if (story.comments.length) {
    const list = make("ul", "comment-list");
    for (const comment of story.comments) {
      const li = make("li", "comment");
      li.append(make("span", "comment-nick", comment.nickname), make("span", "comment-text", comment.text));
      list.append(li);
    }
    box.append(list);
  } else {
    box.append(make("p", "no-comments", "아직 아무도 말을 걸지 않았습니다."));
  }

  const form = make("form", "comment-form");
  const nickInput = make("input");
  Object.assign(nickInput, { name: "nickname", maxLength: 20, placeholder: "닉네임", autocomplete: "off", required: true });
  nickInput.setAttribute("aria-label", "댓글 닉네임");
  const textInput = make("textarea");
  Object.assign(textInput, { name: "text", maxLength: 500, rows: 2, placeholder: "이 이야기에 한마디", required: true });
  textInput.setAttribute("aria-label", "댓글 내용");
  const submit = make("button", "btn", "댓글 달기");
  submit.type = "submit";
  form.append(nickInput, textInput, submit);

  form.addEventListener("submit", (event) => {
    event.preventDefault();
    const nickname = nickInput.value.trim();
    const text = textInput.value.trim();
    if (!nickname || !text) {
      (nickname ? textInput : nickInput).focus();
      return;
    }
    story.comments.push({ nickname, text });
    save();
    renderList(story.id); // 이 이야기는 펼친 채로 다시 그린다
  });

  box.append(form);
  return box;
}

// ---------------------------------------------------------------- 분류 버튼
const filterButtons = document.querySelectorAll(".filter");

function setCategory(category) {
  currentCategory = category;
  filterButtons.forEach((button) => {
    const active = button.dataset.category === category;
    button.classList.toggle("is-active", active);
    button.setAttribute("aria-pressed", String(active));
  });
}

filterButtons.forEach((button) => {
  button.addEventListener("click", () => {
    setCategory(button.dataset.category);
    renderList();
  });
});

// ---------------------------------------------------------------- 이야기 올리기
const storyForm = document.getElementById("story-form");
const formMessage = document.getElementById("form-message");

storyForm.addEventListener("submit", (event) => {
  event.preventDefault();
  const data = new FormData(storyForm);
  const story = {
    id: "story-" + Date.now(),
    nickname: data.get("nickname").trim(),
    category: data.get("category"),
    title: data.get("title").trim(),
    body: data.get("body").trim(),
    createdAt: new Date().toISOString(),
    scared: false,
    comments: [],
  };

  const missing = [
    ["nickname", "닉네임"], ["category", "분류"], ["title", "제목"], ["body", "본문"],
  ].find(([key]) => !story[key]);
  formMessage.classList.remove("is-ok");
  if (missing) {
    formMessage.textContent = `${missing[1]} 칸을 채워 주세요.`;
    storyForm.elements[missing[0]].focus();
    return;
  }

  stories.unshift(story); // 목록 맨 위에
  const saved = save();
  storyForm.reset();
  formMessage.classList.add("is-ok");
  formMessage.textContent = saved
    ? "이야기가 목록 맨 위에 올라갔습니다."
    : "이야기를 올렸지만, 이 브라우저가 저장을 막고 있어 새로고침하면 사라집니다.";

  // 새 글이 보이도록 '전체'로 바꾸고, 펼친 채로 보여 준다
  setCategory("전체");
  renderList(story.id);
  listElement.firstElementChild.scrollIntoView({ behavior: "smooth", block: "start" });
});

// ---------------------------------------------------------------- 체험 데이터 지우기
document.getElementById("reset-button").addEventListener("click", () => {
  if (!confirm("올린 이야기, 댓글, '무서워요'를 모두 지우고 처음 상태로 돌아갈까요?")) return;
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch (error) {
    // 저장소를 쓸 수 없는 경우에도 화면은 처음 상태로 돌린다
  }
  stories = copy(SAMPLE_STORIES);
  setCategory("전체");
  renderList();
  formMessage.textContent = "";
  window.scrollTo({ top: 0, behavior: "smooth" });
});

renderList();
