// src/documents/components/DocumentLayout.jsx
import React from 'react'
import DocumentToolbar from './DocumentToolbar'
import '../styles/documentPrint.css'

export default function DocumentLayout({ title, onBack, children }) {
  return (
    <div className="document-preview-container">
      <DocumentToolbar title={title} onBack={onBack} />
      <div className="document-page-sheet">
        {children}
      </div>
    </div>
  )
}
