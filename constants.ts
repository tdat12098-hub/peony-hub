export const SUBJECTS = ['Toán', 'Ngữ văn', 'Tiếng Anh', 'Sinh học', 'Lịch sử', 'Địa lí'];
export const EXAMS = ['THPTQG 2027', 'ĐGNL chuyên biệt'];
export const TYPES = ['Văn bản', 'Trình chiếu', 'Bảng tính', 'Hình ảnh', 'Video', 'Tệp nén', 'Khác'];
export const LEVELS = ['Nhận biết', 'Thông hiểu', 'Vận dụng', 'Vận dụng cao'];

export const EXT: Record<string, string> = {
  pdf: 'Văn bản', doc: 'Văn bản', docx: 'Văn bản', txt: 'Văn bản', md: 'Văn bản',
  ppt: 'Trình chiếu', pptx: 'Trình chiếu',
  xls: 'Bảng tính', xlsx: 'Bảng tính', csv: 'Bảng tính',
  png: 'Hình ảnh', jpg: 'Hình ảnh', jpeg: 'Hình ảnh', webp: 'Hình ảnh',
  mp4: 'Video', mov: 'Video',
  zip: 'Tệp nén',
};

export const fd = (d: string | Date) => new Date(d).toLocaleDateString('vi-VN');
export const kb = (n: number) => (n > 1048576 ? (n / 1048576).toFixed(1) + ' MB' : Math.round(n / 1024) + ' KB');
