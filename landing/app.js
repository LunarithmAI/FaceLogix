// English lives in index.html; only the translation is kept here.
const vietnamese = {
  meta_title: 'FaceLogix | Chấm công bằng khuôn mặt, tự triển khai',
  meta_description:
    'FaceLogix là hệ thống chấm công mã nguồn mở do bạn tự triển khai. Mọi người chấm công bằng khuôn mặt, hệ thống kiểm tra người thật và ghi giờ đến theo ca làm.',
  og_image_alt: 'FaceLogix: đối chiếu mỗi lượt đến với ca làm',
  skip: 'Chuyển đến nội dung chính',
  brand: 'FaceLogix, về đầu trang',
  nav: 'Các phần trên trang',
  nav_checkin: 'Cách chấm công',
  nav_data: 'Dữ liệu sinh trắc học',
  nav_operators: 'Cho người vận hành',
  nav_deploy: 'Triển khai',
  language: 'Ngôn ngữ',
  github: 'Xem trên GitHub',
  menu: 'Menu',

  hero_title: 'Mỗi lượt đến, đối chiếu với ca làm.',
  hero_body:
    'FaceLogix là hệ thống chấm công mã nguồn mở do bạn tự triển khai. Mọi người chấm công bằng khuôn mặt, hệ thống kiểm tra giả mạo rồi ghi giờ đến theo đúng khung giờ của ca.',
  hero_deploy: 'Xem cách triển khai',

  board_title: 'Một ngày, ba ca làm',
  board_note: 'Ví dụ minh họa. Tên người và giờ giấc đều là hư cấu.',
  board_hint: 'Kéo mốc giờ để xem từng thời điểm.',
  ontime: 'Đúng giờ',
  late: 'Đi muộn',
  missing: 'Chưa chấm vào',
  due_later: 'Chưa đến ca',
  replay: 'Phát lại cả ngày',
  scrub: 'Thời điểm trong ngày',
  shift_morning: 'Ca sáng',
  shift_office: 'Giờ hành chính',
  shift_afternoon: 'Ca chiều',

  checkin_title: 'Một khung hình phải vượt qua mọi bước.',
  checkin_body:
    'Điểm chấm công là trình duyệt trên máy tính bảng, điện thoại hoặc máy tính. Thiết bị gửi một khung hình duy nhất và các bước chạy theo thứ tự này. Khung hình không đạt sẽ không được tính công, và người chấm biết lý do ngay.',
  capture: 'Chụp',
  capture_body: 'Khung hình phải có đúng một khuôn mặt, đủ sáng, đủ nét, đủ lớn và nhìn về phía camera.',
  capture_says: 'Ảnh chưa đủ rõ',
  liveness: 'Người thật',
  liveness_body:
    'Hai mô hình chống giả mạo chấm điểm xem trước camera có phải người thật hay không. Mỗi tổ chức tự đặt mức điểm chấp nhận.',
  liveness_says: 'Không xác nhận được người thật',
  match: 'Đối chiếu',
  match_body:
    'Khuôn mặt được chuyển thành vector đặc trưng và so với những người đã đăng ký trong cùng tổ chức. Nếu hai người quá giống nhau để phân biệt, hệ thống không chấm công cho ai.',
  match_says: 'Không nhận ra khuôn mặt',
  record: 'Ghi nhận',
  record_body:
    'Giờ chấm được lưu theo ca của người đó: đúng giờ, đi muộn, về sớm hoặc ngoài lịch. Số phút ân hạn lấy từ ca làm.',
  record_says: 'Đã chấm vào',
  says: 'Nếu không đạt, thiết bị báo',
  says_ok: 'Khi thành công, thiết bị báo',

  data_title: 'Ảnh bị bỏ đi. 512 con số ở lại.',
  data_body:
    'Khi đăng ký khuôn mặt, ảnh được chuyển thành vector đặc trưng: một dãy số có thể so với dãy số khác. FaceLogix lưu dãy số đó và không giữ lại ảnh.',
  data_caption:
    'Một phần dữ liệu của một khuôn mặt đã đăng ký trong cơ sở dữ liệu. Các giá trị ở đây là ngẫu nhiên, chỉ để minh họa.',
  kept: 'Được lưu trong PostgreSQL của bạn',
  kept_1: 'Vector đặc trưng khuôn mặt, gắn với một người trong một tổ chức',
  kept_2: 'Bản ghi chấm công: người, thiết bị, ca, giờ, trạng thái và độ tin cậy khi đối chiếu',
  kept_3: 'Các lần chỉnh sửa, kèm lý do và bản ghi bị thay thế',
  kept_4: 'Các lượt không khớp với ai: giờ, thiết bị và điểm số, không gắn với người nào',
  not_kept: 'Không được lưu',
  not_kept_1: 'Ảnh đăng ký, kể cả ảnh trong gói nhập hàng loạt',
  not_kept_2: 'Khung hình camera khi chấm vào và chấm ra',
  where: 'Nơi xử lý dữ liệu',
  where_1: 'Trong dịch vụ khuôn mặt chạy cạnh API trên máy chủ của bạn, không mở ra internet',
  where_2: 'Không gửi ảnh hay vector nào đến dịch vụ nhận diện trên đám mây',
  caution:
    'Vector đặc trưng vẫn là dữ liệu sinh trắc học. Nó nằm trong cơ sở dữ liệu và trong mọi bản sao lưu, vì vậy hãy bảo vệ cả hai.',

  operators_title: 'Dành cho người luôn được hỏi “hôm nay ai có mặt?”',
  operators_body:
    'Trang tổng quan trả lời câu đó trước tiên: ai đã đến, ai đi muộn, ai đến ca mà chưa có mặt. Mọi thứ cần để giữ câu trả lời chính xác đều nằm ngay phía sau.',
  shot_alt:
    'Trang tổng quan FaceLogix: 44 trên 54 người có lịch đã chấm vào, 41 đúng giờ, 3 đi muộn, 10 chưa chấm vào, cùng giờ chấm vào trung bình và số thiết bị đang hoạt động.',
  shot_caption: 'Trang tổng quan của FaceLogix với dữ liệu của một tổ chức mẫu.',
  f_people: 'Nhân sự',
  f_people_body: 'Vai trò quản trị viên, quản lý và thành viên. Quản lý chỉ xem được những đơn vị được giao.',
  f_units: 'Đơn vị',
  f_units_body: 'Phòng ban hoặc lớp học, mỗi đơn vị có người và ca làm riêng.',
  f_shifts: 'Ca làm việc',
  f_shifts_body:
    'Giờ bắt đầu, giờ kết thúc và các ngày trong tuần, với ân hạn riêng cho đi muộn và về sớm. Ca đêm có thể kéo qua nửa đêm.',
  f_calendar: 'Lịch',
  f_calendar_body: 'Ngày nghỉ và ngày làm bù, cho toàn tổ chức hoặc cho từng đơn vị.',
  f_devices: 'Thiết bị',
  f_devices_body:
    'Mỗi thiết bị chấm công có thông tin xác thực riêng. Vô hiệu hóa máy bị mất là máy đó không thể chấm công cho ai nữa.',
  f_corrections: 'Chỉnh sửa',
  f_corrections_body: 'Sửa bản ghi sai bằng cách nêu lý do. Bản ghi gốc vẫn còn trong lịch sử.',
  import_title: 'Đưa nhân sự vào bằng một tệp ZIP',
  import_body:
    'Tối đa 100 người mỗi lần nhập. Bạn thấy các dòng lỗi và những người đã có trước khi lưu, rồi chọn bỏ qua hoặc thay thế cho từng trường hợp. Chỉ cần một dòng hoặc một khuôn mặt không đạt, không ai bị thay đổi.',
  import_example: 'Ví dụ tệp people.csv',
  export_title: 'Lấy bản ghi ra dạng CSV',
  export_body:
    'Mỗi lượt chấm vào hoặc chấm ra trong khoảng ngày bạn chọn là một dòng, mở được ngay bằng bảng tính. Dưới đây là một số cột.',
  export_example: 'Ví dụ tệp xuất chấm công',

  deploy_title: 'Chạy trên một máy chủ do bạn kiểm soát.',
  deploy_body:
    'Toàn bộ hệ thống là các dịch vụ Docker Compose. Chỉ PostgreSQL lưu trạng thái, và khi vận hành thật chỉ mở cổng 80 và 443.',
  local_title: 'Chạy thử trên máy của bạn',
  local_body: 'Bạn cần Docker với Compose v2, curl, ít nhất 8 GB RAM và 2 GB dung lượng trống.',
  local_after:
    'Tập lệnh tạo các image, tải và xác minh mô hình khuôn mặt, chạy migration và chờ đến khi mọi dịch vụ sẵn sàng. Sau đó mở <code>https://localhost:5173</code> và chấp nhận chứng chỉ cục bộ.',
  prod_title: 'Đưa vào vận hành',
  prod_1: 'Tạo tệp thông tin bí mật cho tên miền của bạn.',
  prod_2: 'Chép chứng chỉ TLS và khóa mà bạn đang quản lý vào đây.',
  prod_3:
    'Triển khai. Tập lệnh xác minh bản sao lưu cơ sở dữ liệu trước khi migration, và chỉ hoàn tất khi mọi dịch vụ báo sẵn sàng.',
  prod_after:
    'Hãy lên lịch bảo trì: ứng dụng tạm dừng trong lúc migration. <code>deploy.sh --rollback</code> đưa về bản phát hành trước, còn <code>backup.sh</code> tạo bản sao lưu nén kèm mã kiểm tra.',
  guide: 'Đọc hướng dẫn triển khai đầy đủ',
  copy: 'Sao chép',
  stack_title: 'Công nghệ sử dụng',
  s_web: 'Ứng dụng web',
  s_face: 'Mô hình khuôn mặt',
  s_db: 'Cơ sở dữ liệu',
  s_edge: 'Lớp biên',
  s_runtime: 'Môi trường chạy',

  closing_title: 'Hãy đọc mã nguồn trước khi giao cho nó những khuôn mặt.',
  closing_body:
    'Ứng dụng, luồng xử lý khuôn mặt và các tập lệnh triển khai đều nằm trong một kho mã nguồn theo giấy phép MIT.',
  license: 'Giấy phép MIT',
  docs: 'Tài liệu',
  issues: 'Báo lỗi',
};

const runtime = {
  en: {
    due: (time) => `Due ${time}`,
    copied: 'Copied',
    summary: (time, count, total) =>
      `${time}. ${count.ontime + count.late} of ${total} checked in, ${count.late} late, ${count.missing} not checked in.`,
  },
  vi: {
    due: (time) => `Vào ca ${time}`,
    copied: 'Đã chép',
    summary: (time, count, total) =>
      `${time}. ${count.ontime + count.late} trên ${total} người đã chấm vào, ${count.late} đi muộn, ${count.missing} chưa chấm vào.`,
  },
};

const STORAGE_KEY = 'facelogix-language';
const root = document.documentElement;
const $ = (selector, scope = document) => scope.querySelector(selector);
const $$ = (selector, scope = document) => [...scope.querySelectorAll(selector)];

/* Language */

const meta = {
  description: $$('meta[name="description"], meta[property="og:description"]'),
  title: $('meta[property="og:title"]'),
  imageAlt: $('meta[property="og:image:alt"]'),
  locale: $('meta[property="og:locale"]'),
};
const english = {
  meta_title: document.title,
  meta_description: meta.description[0].content,
  og_image_alt: meta.imageAlt.content,
};
for (const element of $$('[data-i18n]')) english[element.dataset.i18n] ??= element.innerHTML.trim();
for (const element of $$('[data-i18n-label]')) english[element.dataset.i18nLabel] ??= element.getAttribute('aria-label');
for (const element of $$('[data-i18n-alt]')) english[element.dataset.i18nAlt] ??= element.alt;

const dictionaries = { en: english, vi: vietnamese };
let language = 'en';
const text = (key) => dictionaries[language][key] ?? english[key];

function initialLanguage() {
  const requested = new URLSearchParams(location.search).get('lang');
  if (requested in dictionaries) return requested;
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored in dictionaries) return stored;
  } catch {
    // Storage can be blocked; fall back to the browser language.
  }
  return navigator.language.toLowerCase().startsWith('vi') ? 'vi' : 'en';
}

function setLanguage(next) {
  language = next;
  root.lang = next;
  document.title = text('meta_title');
  meta.title.content = text('meta_title');
  for (const tag of meta.description) tag.content = text('meta_description');
  meta.imageAlt.content = text('og_image_alt');
  meta.locale.content = next === 'vi' ? 'vi_VN' : 'en_US';
  for (const element of $$('[data-i18n]')) element.innerHTML = text(element.dataset.i18n);
  for (const element of $$('[data-i18n-label]')) element.setAttribute('aria-label', text(element.dataset.i18nLabel));
  for (const element of $$('[data-i18n-alt]')) element.alt = text(element.dataset.i18nAlt);
  for (const element of $$('[data-src-vi]')) {
    const attribute = element.tagName === 'SOURCE' ? 'srcset' : 'src';
    element.dataset.srcEn ??= element.getAttribute(attribute);
    element.setAttribute(attribute, next === 'vi' ? element.dataset.srcVi : element.dataset.srcEn);
  }
  for (const button of $$('[data-language]')) {
    button.setAttribute('aria-pressed', String(button.dataset.language === next));
  }
  drawBoard();
}

for (const button of $$('[data-language]')) {
  button.addEventListener('click', () => {
    setLanguage(button.dataset.language);
    try {
      localStorage.setItem(STORAGE_KEY, language);
    } catch {
      // The choice still applies to this visit through the URL.
    }
    const url = new URL(location.href);
    if (language === 'en') url.searchParams.delete('lang');
    else url.searchParams.set('lang', language);
    history.replaceState(null, '', url);
  });
}

/* The day board */

const LATE_GRACE = 5;
const DAY_START = 320;
const REST = 950;
const PLAY_MS = 4800;

const board = $('.board');
const scrub = $('#scrub');
const nowLabel = $('.now');
const replay = $('#replay');
const minutes = (element, name) => {
  const value = getComputedStyle(element).getPropertyValue(name).trim();
  return value === '' ? null : Number(value);
};
const people = $$('.person').map((element) => ({
  element,
  status: $('.status', element),
  start: minutes(element, '--start'),
  in: minutes(element, '--in'),
  out: minutes(element, '--out'),
}));
const ticks = $$('.ticks span').map((element) => ({ element, at: minutes(element, '--at') }));
let now = REST;
let frame = 0;

const clock = (minute) =>
  `${String(Math.floor(minute / 60)).padStart(2, '0')}:${String(Math.floor(minute % 60)).padStart(2, '0')}`;

function stateAt(person, minute) {
  if (person.in !== null && minute >= person.in) return person.in > person.start + LATE_GRACE ? 'late' : 'ontime';
  return minute > person.start + LATE_GRACE ? 'missing' : 'due';
}

function drawBoard() {
  const count = { ontime: 0, late: 0, missing: 0, due: 0 };
  board.style.setProperty('--now', now);
  for (const person of people) {
    const state = stateAt(person, now);
    count[state] += 1;
    person.element.dataset.state = state;
    person.element.toggleAttribute('data-left', person.out !== null && now >= person.out);
    const label = state === 'due' ? runtime[language].due(clock(person.start)) : text(state);
    if (person.status.textContent !== label) person.status.textContent = label;
  }
  for (const [state, value] of Object.entries(count)) $(`[data-count="${state}"]`).textContent = value;
  for (const tick of ticks) tick.element.classList.toggle('is-covered', Math.abs(tick.at - now) < tickClearance);
  nowLabel.textContent = clock(now);
  scrub.value = Math.round(now);
  scrub.setAttribute('aria-valuetext', runtime[language].summary(clock(now), count, people.length));
}

let tickClearance = 60;
new ResizeObserver(([entry]) => {
  // Half the time label plus half an hour label, converted from pixels to minutes.
  tickClearance = (((nowLabel.offsetWidth + 48) / 2) * 1080) / entry.contentRect.width;
  drawBoard();
}).observe($('.axis-track'));

function playDay() {
  cancelAnimationFrame(frame);
  const began = performance.now();
  const step = (time) => {
    const progress = Math.min(1, Math.max(0, (time - began) / PLAY_MS));
    const eased = 1 - (1 - progress) ** 2;
    now = DAY_START + (REST - DAY_START) * eased;
    drawBoard();
    if (progress < 1) frame = requestAnimationFrame(step);
  };
  now = DAY_START;
  drawBoard();
  frame = requestAnimationFrame(step);
}

scrub.addEventListener('input', () => {
  cancelAnimationFrame(frame);
  now = Number(scrub.value);
  drawBoard();
});
replay.addEventListener('click', playDay);

/* Menu */

const menu = $('.menu');
menu.addEventListener('click', (event) => {
  if (event.target.closest('a')) menu.open = false;
});
menu.addEventListener('keydown', (event) => {
  if (event.key !== 'Escape' || !menu.open) return;
  menu.open = false;
  $('summary', menu).focus();
});
document.addEventListener('click', (event) => {
  if (!menu.contains(event.target)) menu.open = false;
});

/* Copy buttons */

for (const button of navigator.clipboard ? $$('.copy') : []) {
  button.hidden = false;
  button.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText($('code', button.parentElement).textContent);
    } catch {
      return;
    }
    button.textContent = runtime[language].copied;
    $('#announcer').textContent = runtime[language].copied;
    setTimeout(() => {
      button.textContent = text('copy');
      $('#announcer').textContent = '';
    }, 2000);
  });
}

scrub.hidden = false;
$('#scrub-hint').hidden = false;
setLanguage(initialLanguage());
if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
  replay.hidden = false;
  playDay();
}
