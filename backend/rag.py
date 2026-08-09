import os

import numpy as np
import faiss
from sentence_transformers import SentenceTransformer

import torch

# Cache the embedding model globally
_embed_model = None

def get_embed_model():
    global _embed_model
    if _embed_model is None:
        print("Loading SentenceTransformer model 'all-MiniLM-L6-v2'...")
        device = "cuda" if torch.cuda.is_available() else "cpu"
        print(f"SentenceTransformer using device: {device}")
        _embed_model = SentenceTransformer('all-MiniLM-L6-v2', device=device)
    return _embed_model

def build_and_search_rag(articles: list, query: str, top_k: int = 10) -> list:
    """
    Dynamically embeds article text content, indexes them in a FAISS Flat Index,
    and returns the top_k most relevant articles matching the query.
    """
    if not articles:
        return []
        
    model = get_embed_model()
    
    # Prepare text representations for embedding
    # We combine Title, Source, Authors and Summary for richer vector comparisons
    doc_texts = []
    for art in articles:
        text = (
            f"Title: {art.get('title', '')}. "
            f"Journal: {art.get('source', '')}. "
            f"Summary: {art.get('summary', '')}."
        )
        doc_texts.append(text)
        
    # Generate embeddings
    doc_embeddings = model.encode(doc_texts, show_progress_bar=False)
    doc_embeddings = np.array(doc_embeddings).astype('float32')
    
    # Normalize embeddings for cosine similarity (Inner Product index)
    faiss.normalize_L2(doc_embeddings)
    
    # Get dimension size
    dimension = doc_embeddings.shape[1]
    
    # Build a FAISS Index Flat Inner Product (for Cosine Similarity)
    index = faiss.IndexFlatIP(dimension)
    index.add(doc_embeddings)
    
    # Encode query
    query_embedding = model.encode([query], show_progress_bar=False)
    query_embedding = np.array(query_embedding).astype('float32')
    faiss.normalize_L2(query_embedding)
    
    # Search index
    # If the number of articles is less than top_k, clip top_k
    k = min(top_k, len(articles))
    
    # D: similarities, I: indices
    D, I = index.search(query_embedding, k)
    
    # Map back to original articles
    retrieved_articles = []
    for rank, idx in enumerate(I[0]):
        if idx == -1:
            continue
        art = articles[idx].copy()
        
        # Scale the raw cosine similarity (typically in [0.1, 0.8]) to a user-friendly range [60%, 99%]
        raw_val = float(D[0][rank])
        scaled_sim = 0.65 + (raw_val - 0.1) * 0.47
        scaled_sim = min(0.99, max(0.60, scaled_sim))
        
        art["similarity"] = scaled_sim
        retrieved_articles.append(art)
        
    return retrieved_articles
