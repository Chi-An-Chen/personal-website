"""Build two-page public resumes from the website's shared professional facts.

Requires reportlab and pypdf. Pass Unicode TrueType font paths on non-macOS hosts.
Fonts are embedded as subsets in the PDFs, never copied into the Site assets.
"""
import argparse
import json
import subprocess
from pathlib import Path
from xml.sax.saxutils import escape

from reportlab.lib import colors
from reportlab.lib.enums import TA_LEFT
from reportlab.lib.styles import ParagraphStyle
from reportlab.lib.pagesizes import A4
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer, PageBreak, KeepTogether
from pypdf import PdfReader

ROOT = Path(__file__).resolve().parents[1]
ORIGIN = 'https://chi-an-chen.github.io/personal-website'
parser = argparse.ArgumentParser()
parser.add_argument('--font-regular', default='/System/Library/Fonts/Supplemental/Arial Unicode.ttf')
parser.add_argument('--font-bold', default='/System/Library/Fonts/STHeiti Medium.ttc')
args = parser.parse_args()
pdfmetrics.registerFont(TTFont('Resume', args.font_regular))
pdfmetrics.registerFont(TTFont('ResumeBold', args.font_bold))
pdfmetrics.registerFontFamily('Resume', normal='Resume', bold='ResumeBold', italic='Resume', boldItalic='ResumeBold')

INK = colors.HexColor('#15262c')
MUTED = colors.HexColor('#4b6268')
ACCENT = colors.HexColor('#286b5e')
RULE = colors.HexColor('#b9ccc8')
styles = {
    'body': ParagraphStyle('body', fontName='Resume', fontSize=10.3, leading=15.2, textColor=INK, spaceAfter=4, wordWrap='CJK'),
    'small': ParagraphStyle('small', fontName='Resume', fontSize=8.5, leading=12.3, textColor=MUTED, spaceAfter=4, wordWrap='CJK'),
    'label': ParagraphStyle('label', fontName='Resume', fontSize=8, leading=12, textColor=ACCENT, spaceAfter=5),
    'name': ParagraphStyle('name', fontName='ResumeBold', fontSize=28, leading=35, textColor=INK, spaceAfter=7),
    'section': ParagraphStyle('section', fontName='ResumeBold', fontSize=12, leading=17, textColor=ACCENT, spaceBefore=12, spaceAfter=9),
    'title': ParagraphStyle('title', fontName='ResumeBold', fontSize=11, leading=16, textColor=INK, spaceAfter=4, wordWrap='CJK'),
    'bullet': ParagraphStyle('bullet', fontName='Resume', fontSize=10.3, leading=15.2, textColor=INK, spaceAfter=4, leftIndent=10, firstLineIndent=-8, wordWrap='CJK'),
}

def clean(text):
    return str(text).replace('—', '-').replace('–', '-').replace('‑', '-').replace('\u00a0', ' ')

def para(text, style='body'):
    return Paragraph(escape(clean(text)), styles[style])

def link(text, url, style='small'):
    return Paragraph(f'<link href="{escape(url)}" color="#286b5e">{escape(clean(text))}</link>', styles[style])

def footer(canvas, doc):
    canvas.saveState()
    width, _ = A4
    canvas.setStrokeColor(RULE)
    canvas.line(44, 39, width - 44, 39)
    canvas.setFillColor(MUTED)
    canvas.setFont('Resume', 7.5)
    canvas.drawString(44, 25, 'Chi-An Chen  /  Research & Engineering')
    canvas.drawRightString(width - 44, 25, f'{doc.page} / 2')
    canvas.restoreState()

query = "import fs from 'node:fs'; import {resumeData} from './professional-content.mjs'; const r=JSON.parse(fs.readFileSync('records.json')); console.log(JSON.stringify(['en','zh'].map(l=>resumeData(l,r))));"
datasets = json.loads(subprocess.check_output(['node', '--input-type=module', '-e', query], cwd=ROOT/'src/data', text=True))
destination = ROOT / 'public/assets/resume'
destination.mkdir(parents=True, exist_ok=True)

for data in datasets:
    zh = data['locale'] == 'zh'
    path = '/zh/' if zh else '/'
    flow = [para('RESEARCH & ENGINEERING', 'label'), para('陳麒安  Chi-An Chen' if zh else data['name'], 'name')]
    flow += [para(data['current'] + '  |  ' + data['student'], 'small'), para(data['summary'])]
    flow += [link('Portfolio & résumé', ORIGIN + path + 'resume/'),
             Paragraph(f'<link href="{data["links"]["linkedin"]}" color="#286b5e">LinkedIn</link>   /   <link href="{data["links"]["github"]}" color="#286b5e">GitHub</link>', styles['small']),
             para(('更新：' if zh else 'Updated: ') + data['updated'], 'small'),
             para('精選經歷' if zh else 'EXPERIENCE', 'section')]
    for role in data['experience']:
        block = [para(role['title'], 'title'), para(f'{role["org"]}  |  {role["source"]}  |  {role["date"]}', 'small')]
        block += [para('- ' + item, 'bullet') for item in role['bullets']]
        block += [Spacer(1, 7)]
        flow.append(KeepTogether(block))
    flow += [PageBreak(), para('陳麒安  /  研究與實作' if zh else 'CHI-AN CHEN  /  RESEARCH & PRACTICE', 'label'),
             para('代表案例' if zh else 'SELECTED WORK', 'section')]
    for case in data['cases']:
        block = [para(case['name'] + '  |  ' + case['source'], 'title'), para(case['task']), para(case['contribution'])]
        if case['status']:
            block.append(para(case['status'], 'small'))
        block += [link('完整案例' if zh else 'Case study', ORIGIN + path + 'work/#detail-' + case['id']), Spacer(1, 5)]
        flow.append(KeepTogether(block))
    flow.append(para('能力與工具' if zh else 'SKILLS & TOOLS', 'section'))
    for skill in data['skills']:
        flow.append(para(skill['title'] + '  |  ' + ' · '.join(skill['tools'])))
    flow.append(para('學歷' if zh else 'EDUCATION', 'section'))
    for education in data['education']:
        flow.append(para(education['school'] + '  |  ' + education['degree'] + '  |  ' + education['date']))
    flow.append(para(data['researchNote'], 'small'))
    flow.append(para('精選發表與團隊肯定' if zh else 'SELECTED PUBLICATIONS & TEAM RECOGNITION', 'section'))
    for paper in data['publications']:
        award = next((a for a in data['awards'] if a['venue'] == f'{paper["venue"]} {paper["year"]}'), None)
        block = [para(paper['title'], 'title'), para(paper['authors'], 'small')]
        award_text = f'{paper["venue"]} {paper["year"]}'
        if award:
            award_text += '  |  ' + award['name'] + ('（團隊獎項）' if zh else ' (team award)')
        block.append(link(award_text, ORIGIN + path + 'achievements/#paper-' + paper['id']))
        flow.append(KeepTogether(block))
    flow.append(para('  ·  '.join(item['name'] + ': ' + item['status'] for item in data['researchStates']), 'small'))
    flow.append(para('認證與持續學習' if zh else 'CREDENTIALS & CONTINUED LEARNING', 'section'))
    for credential in data['credentials']:
        flow.append(para(credential['name'] + '  |  ' + credential['type'], 'small'))
    target = destination / f'chi-an-chen-{data["locale"]}.pdf'
    doc = SimpleDocTemplate(str(target), pagesize=A4, rightMargin=44, leftMargin=44,
                            topMargin=36, bottomMargin=51, title=f'Chi-An Chen - Resume ({data["locale"]})',
                            author='Chi-An Chen', subject='Research and Engineering', pageCompression=1)
    doc.build(flow, onFirstPage=footer, onLaterPages=footer)
    reader = PdfReader(target)
    assert len(reader.pages) == 2, f'{target}: unexpected {len(reader.pages)} pages'
    text = '\n'.join(page.extract_text() for page in reader.pages)
    assert 'PAPAGO!' in text and 'CROP' in text and 'VeriTool' in text
    assert all(private not in text for private in ['/Users/', 'OneDrive', 'AI CUP'])
    print(f'{target.relative_to(ROOT)}: 2 pages; shared content and public contact links verified')
