import { Link } from 'react-router-dom';
import Badge from './ui/Badge';
import Icon from './ui/Icon';
import { yearLabel } from '../utils/format';

/** Subject card: name, code, branch, year, semester, #units, #PDFs, Open Subject. */
export default function SubjectCard({ subject, to }) {
  return (
    <Link to={to} className="group bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-gutter-md flex flex-col gap-gutter-sm hover:border-light-primary hover:bg-primary-tint/20 transition-colors duration-state-change">
      <div className="flex items-center justify-between gap-gutter-sm">
        <span className="font-mono text-mono-md text-light-primary">{subject.code}</span>
        <Badge tone="neutral">{subject.branch_code}</Badge>
      </div>
      <span className="font-title text-title-md text-light-on-surface">{subject.name}</span>
      <span className="font-body text-body-sm text-light-on-surface-variant">{yearLabel(subject.year_number)} · Semester {subject.semester_number}</span>
      <div className="flex items-center gap-gutter-md font-body text-body-sm text-light-on-surface-variant tabular-nums">
        <span className="inline-flex items-center gap-1"><Icon name="format_list_numbered" className="text-[16px]" />{subject.units_count} units</span>
        <span className="inline-flex items-center gap-1"><Icon name="picture_as_pdf" className="text-[16px]" />{subject.pdf_count} PDFs</span>
      </div>
      <span className="mt-1 inline-flex items-center gap-1 font-label text-label-lg text-light-primary">Open Subject <Icon name="arrow_forward" className="text-[18px] transition-transform group-hover:translate-x-0.5" /></span>
    </Link>
  );
}
