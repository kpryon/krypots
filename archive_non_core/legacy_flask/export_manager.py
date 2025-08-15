#!/usr/bin/env python3
"""
Export Manager for Reddit Scraper
Handles exporting scraped data to various formats including HTML, PDF, Word, and TXT
"""

import json
from pathlib import Path
from datetime import datetime
from typing import List, Dict, Any
import html

# PDF generation
from reportlab.lib import colors
from reportlab.lib.pagesizes import letter, A4
from reportlab.platypus import SimpleDocTemplate, Table, TableStyle, Paragraph, Spacer, PageBreak
from reportlab.platypus import Image, KeepTogether
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.lib.units import inch
from reportlab.lib.enums import TA_CENTER, TA_LEFT

# Word document generation
from docx import Document
from docx.shared import Inches, Pt, RGBColor
from docx.enum.text import WD_ALIGN_PARAGRAPH


class ExportManager:
    """Manages exporting Reddit data to various formats"""
    
    def __init__(self, output_dir: str = "scraper_output/exports"):
        """
        Initialize the Export Manager
        
        Args:
            output_dir: Directory to save exported files
        """
        self.output_dir = Path(output_dir)
        self.output_dir.mkdir(parents=True, exist_ok=True)
        
    def export_to_txt(self, posts: List[Dict[str, Any]], filename: str = None) -> Path:
        """
        Export posts to plain text file
        
        Args:
            posts: List of post dictionaries
            filename: Optional filename (auto-generated if not provided)
            
        Returns:
            Path to the exported file
        """
        if not filename:
            timestamp = datetime.now().strftime('%Y%m%d_%H%M%S')
            filename = f"reddit_export_{timestamp}.txt"
        
        file_path = self.output_dir / filename
        
        with open(file_path, 'w', encoding='utf-8') as f:
            f.write("="*80 + "\n")
            f.write("REDDIT DATA EXPORT - KRYPTOS K4\n")
            f.write(f"Generated: {datetime.now().strftime('%Y-%m-%d %H:%M:%S')}\n")
            f.write(f"Total Posts: {len(posts)}\n")
            f.write("="*80 + "\n\n")
            
            for i, post in enumerate(posts, 1):
                f.write(f"POST #{i}\n")
                f.write("-"*40 + "\n")
                f.write(f"Title: {post.get('title', 'No Title')}\n")
                f.write(f"Author: u/{post.get('author', '[deleted]')}\n")
                f.write(f"Score: {post.get('score', 0)}\n")
                f.write(f"Comments: {post.get('comments_count', 0)}\n")
                
                if 'created_utc' in post:
                    created = datetime.fromtimestamp(post['created_utc'])
                    f.write(f"Posted: {created.strftime('%Y-%m-%d %H:%M:%S')}\n")
                
                f.write(f"\nContent:\n")
                f.write(post.get('body', post.get('selftext', 'No content available')))
                f.write("\n\n" + "="*80 + "\n\n")
        
        return file_path
    
    def export_to_json(self, posts: List[Dict[str, Any]], filename: str = None) -> Path:
        """
        Export posts to JSON file
        
        Args:
            posts: List of post dictionaries
            filename: Optional filename
            
        Returns:
            Path to the exported file
        """
        if not filename:
            timestamp = datetime.now().strftime('%Y%m%d_%H%M%S')
            filename = f"reddit_export_{timestamp}.json"
        
        file_path = self.output_dir / filename
        
        export_data = {
            'export_info': {
                'source': 'Reddit - r/KryptosK4',
                'export_date': datetime.now().isoformat(),
                'total_posts': len(posts),
                'format_version': '1.0'
            },
            'posts': posts
        }
        
        with open(file_path, 'w', encoding='utf-8') as f:
            json.dump(export_data, f, indent=2, ensure_ascii=False)
        
        return file_path
    
    def export_to_html(self, posts: List[Dict[str, Any]], filename: str = None) -> Path:
        """
        Export posts to HTML file
        
        Args:
            posts: List of post dictionaries
            filename: Optional filename
            
        Returns:
            Path to the exported file
        """
        if not filename:
            timestamp = datetime.now().strftime('%Y%m%d_%H%M%S')
            filename = f"reddit_export_{timestamp}.html"
        
        file_path = self.output_dir / filename
        
        html_content = """<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Reddit Export - Kryptos K4</title>
    <style>
        body {
            font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
            line-height: 1.6;
            max-width: 900px;
            margin: 0 auto;
            padding: 20px;
            background: #f5f5f5;
        }
        h1 {
            color: #ff4500;
            border-bottom: 3px solid #ff4500;
            padding-bottom: 10px;
        }
        .metadata {
            background: white;
            padding: 15px;
            border-radius: 8px;
            margin-bottom: 20px;
            box-shadow: 0 2px 4px rgba(0,0,0,0.1);
        }
        .post {
            background: white;
            padding: 20px;
            margin-bottom: 20px;
            border-radius: 8px;
            box-shadow: 0 2px 4px rgba(0,0,0,0.1);
        }
        .post-header {
            border-bottom: 1px solid #e0e0e0;
            padding-bottom: 10px;
            margin-bottom: 15px;
        }
        .post-title {
            color: #1a1a1a;
            font-size: 1.2em;
            font-weight: bold;
            margin-bottom: 5px;
        }
        .post-meta {
            color: #666;
            font-size: 0.9em;
        }
        .post-content {
            white-space: pre-wrap;
            color: #333;
        }
        .stats {
            display: flex;
            gap: 20px;
            margin-top: 10px;
        }
        .stat {
            padding: 5px 10px;
            background: #f0f0f0;
            border-radius: 5px;
            font-size: 0.9em;
        }
        .toc {
            background: white;
            padding: 20px;
            border-radius: 8px;
            margin-bottom: 30px;
        }
        .toc-item {
            padding: 5px 0;
            border-bottom: 1px solid #f0f0f0;
        }
        .toc-item a {
            color: #0066cc;
            text-decoration: none;
        }
        .toc-item a:hover {
            text-decoration: underline;
        }
    </style>
</head>
<body>
    <h1>Reddit Data Export - r/KryptosK4</h1>
    
    <div class="metadata">
        <h2>Export Information</h2>
        <p><strong>Generated:</strong> """ + datetime.now().strftime('%Y-%m-%d %H:%M:%S') + """</p>
        <p><strong>Total Posts:</strong> """ + str(len(posts)) + """</p>
        <p><strong>Subreddit:</strong> r/KryptosK4</p>
    </div>
    
    <div class="toc">
        <h2>Table of Contents</h2>
"""
        
        # Add table of contents
        for i, post in enumerate(posts, 1):
            title = html.escape(post.get('title', 'Untitled')[:80])
            html_content += f'        <div class="toc-item"><a href="#post-{i}">{i}. {title}</a></div>\n'
        
        html_content += """    </div>
    
    <div class="posts">
"""
        
        # Add posts
        for i, post in enumerate(posts, 1):
            title = html.escape(post.get('title', 'Untitled'))
            author = html.escape(post.get('author', '[deleted]'))
            score = post.get('score', 0)
            comments = post.get('comments_count', 0)
            content = html.escape(post.get('body', post.get('selftext', 'No content available')))
            
            created_str = ''
            if 'created_utc' in post:
                created = datetime.fromtimestamp(post['created_utc'])
                created_str = created.strftime('%Y-%m-%d %H:%M:%S')
            
            html_content += f"""
        <div class="post" id="post-{i}">
            <div class="post-header">
                <div class="post-title">{title}</div>
                <div class="post-meta">
                    by u/{author} {f'• Posted: {created_str}' if created_str else ''}
                </div>
                <div class="stats">
                    <span class="stat">⬆ {score} points</span>
                    <span class="stat">💬 {comments} comments</span>
                </div>
            </div>
            <div class="post-content">{content}</div>
        </div>
"""
        
        html_content += """
    </div>
</body>
</html>
"""
        
        with open(file_path, 'w', encoding='utf-8') as f:
            f.write(html_content)
        
        return file_path
    
    def export_to_pdf(self, posts: List[Dict[str, Any]], filename: str = None) -> Path:
        """
        Export posts to PDF file
        
        Args:
            posts: List of post dictionaries
            filename: Optional filename
            
        Returns:
            Path to the exported file
        """
        if not filename:
            timestamp = datetime.now().strftime('%Y%m%d_%H%M%S')
            filename = f"reddit_export_{timestamp}.pdf"
        
        file_path = self.output_dir / filename
        
        # Create PDF document
        doc = SimpleDocTemplate(
            str(file_path),
            pagesize=letter,
            rightMargin=72,
            leftMargin=72,
            topMargin=72,
            bottomMargin=18
        )
        
        # Container for the 'Flowable' objects
        elements = []
        
        # Define styles
        styles = getSampleStyleSheet()
        title_style = ParagraphStyle(
            'CustomTitle',
            parent=styles['Title'],
            fontSize=24,
            textColor=colors.HexColor('#ff4500'),
            spaceAfter=30,
            alignment=TA_CENTER
        )
        heading_style = ParagraphStyle(
            'CustomHeading',
            parent=styles['Heading1'],
            fontSize=16,
            textColor=colors.HexColor('#333333'),
            spaceAfter=12
        )
        normal_style = styles['Normal']
        
        # Add title
        elements.append(Paragraph("Reddit Data Export - r/KryptosK4", title_style))
        elements.append(Spacer(1, 12))
        
        # Add metadata
        metadata = f"""
        <b>Generated:</b> {datetime.now().strftime('%Y-%m-%d %H:%M:%S')}<br/>
        <b>Total Posts:</b> {len(posts)}<br/>
        <b>Subreddit:</b> r/KryptosK4
        """
        elements.append(Paragraph(metadata, normal_style))
        elements.append(Spacer(1, 20))
        
        # Add posts
        for i, post in enumerate(posts, 1):
            # Post header
            post_title = post.get('title', 'Untitled')[:100]
            elements.append(Paragraph(f"Post #{i}: {post_title}", heading_style))
            
            # Post metadata
            author = post.get('author', '[deleted]')
            score = post.get('score', 0)
            comments = post.get('comments_count', 0)
            
            meta_text = f"<b>Author:</b> u/{author} | <b>Score:</b> {score} | <b>Comments:</b> {comments}"
            elements.append(Paragraph(meta_text, normal_style))
            elements.append(Spacer(1, 12))
            
            # Post content (truncate if too long)
            content = post.get('body', post.get('selftext', 'No content available'))
            if len(content) > 2000:
                content = content[:2000] + "... [truncated]"
            
            # Escape special characters for PDF
            content = content.replace('&', '&amp;').replace('<', '&lt;').replace('>', '&gt;')
            elements.append(Paragraph(content, normal_style))
            
            # Add page break after each post (except last)
            if i < len(posts):
                elements.append(PageBreak())
        
        # Build PDF
        doc.build(elements)
        
        return file_path
    
    def export_to_word(self, posts: List[Dict[str, Any]], filename: str = None) -> Path:
        """
        Export posts to Word document
        
        Args:
            posts: List of post dictionaries
            filename: Optional filename
            
        Returns:
            Path to the exported file
        """
        if not filename:
            timestamp = datetime.now().strftime('%Y%m%d_%H%M%S')
            filename = f"reddit_export_{timestamp}.docx"
        
        file_path = self.output_dir / filename
        
        # Create Word document
        doc = Document()
        
        # Add title
        title = doc.add_heading('Reddit Data Export - r/KryptosK4', 0)
        title.alignment = WD_ALIGN_PARAGRAPH.CENTER
        
        # Add metadata
        doc.add_heading('Export Information', level=1)
        doc.add_paragraph(f'Generated: {datetime.now().strftime("%Y-%m-%d %H:%M:%S")}')
        doc.add_paragraph(f'Total Posts: {len(posts)}')
        doc.add_paragraph('Subreddit: r/KryptosK4')
        doc.add_page_break()
        
        # Add table of contents
        doc.add_heading('Table of Contents', level=1)
        for i, post in enumerate(posts, 1):
            title = post.get('title', 'Untitled')[:80]
            doc.add_paragraph(f'{i}. {title}', style='List Number')
        doc.add_page_break()
        
        # Add posts
        for i, post in enumerate(posts, 1):
            # Post title
            doc.add_heading(f'Post #{i}', level=1)
            doc.add_heading(post.get('title', 'Untitled'), level=2)
            
            # Post metadata
            meta_para = doc.add_paragraph()
            meta_para.add_run('Author: ').bold = True
            meta_para.add_run(f"u/{post.get('author', '[deleted]')}  ")
            meta_para.add_run('Score: ').bold = True
            meta_para.add_run(f"{post.get('score', 0)}  ")
            meta_para.add_run('Comments: ').bold = True
            meta_para.add_run(str(post.get('comments_count', 0)))
            
            if 'created_utc' in post:
                created = datetime.fromtimestamp(post['created_utc'])
                meta_para.add_run('\n')
                meta_para.add_run('Posted: ').bold = True
                meta_para.add_run(created.strftime('%Y-%m-%d %H:%M:%S'))
            
            # Post content
            doc.add_heading('Content:', level=3)
            content = post.get('body', post.get('selftext', 'No content available'))
            
            # Split long content into paragraphs for better formatting
            content_lines = content.split('\n\n')
            for line in content_lines:
                if line.strip():
                    doc.add_paragraph(line.strip())
            
            # Add page break after each post (except last)
            if i < len(posts):
                doc.add_page_break()
        
        # Save document
        doc.save(str(file_path))
        
        return file_path
    
    def export_all_formats(self, posts: List[Dict[str, Any]], base_filename: str = None) -> Dict[str, Path]:
        """
        Export posts to all available formats
        
        Args:
            posts: List of post dictionaries
            base_filename: Base filename (without extension)
            
        Returns:
            Dictionary mapping format to file path
        """
        if not base_filename:
            timestamp = datetime.now().strftime('%Y%m%d_%H%M%S')
            base_filename = f"reddit_export_{timestamp}"
        
        results = {
            'txt': self.export_to_txt(posts, f"{base_filename}.txt"),
            'json': self.export_to_json(posts, f"{base_filename}.json"),
            'html': self.export_to_html(posts, f"{base_filename}.html"),
            'pdf': self.export_to_pdf(posts, f"{base_filename}.pdf"),
            'docx': self.export_to_word(posts, f"{base_filename}.docx")
        }
        
        return results


# Example usage
if __name__ == "__main__":
    # Sample data for testing
    sample_posts = [
        {
            'title': 'First thoughts on K4',
            'author': 'cryptoenthusiast',
            'score': 42,
            'comments_count': 15,
            'body': 'I believe the key to solving K4 lies in understanding the context...',
            'created_utc': 1704067200
        },
        {
            'title': 'New approach to the Berlin Clock theory',
            'author': 'puzzlesolver',
            'score': 28,
            'comments_count': 8,
            'body': 'After reviewing Sanborn\'s statements about clocks and time...',
            'created_utc': 1704153600
        }
    ]
    
    # Create export manager
    exporter = ExportManager()
    
    # Export to all formats
    print("Exporting sample data to all formats...")
    results = exporter.export_all_formats(sample_posts, "kryptos_sample")
    
    for format_type, file_path in results.items():
        print(f"Exported {format_type.upper()}: {file_path}")