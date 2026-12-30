# Authentic Indian Sign Language (ISL) Datasets

SignBridge AI uses Indian Sign Language exclusively and never substitutes ASL data or synthetic gestures as authentic ISL.

## 1. INCLUDE — Indian Sign Language Dataset
- **Repository:** https://github.com/AI4Bharat/INCLUDE
- **Dataset Archive:** https://zenodo.org/record/4010759
- **Scope:** 263 ISL word signs across 15 categories, 4,287 videos, 7 signers.
- **Citation:** Sridhar et al., *INCLUDE: A Large Scale Dataset for Indian Sign Language Recognition*, ACM Multimedia 2020.
- **Setup:** Download from Zenodo, extract into `ml/datasets/INCLUDE/`, and run `python ml/preprocessing/preprocess.py --dataset-root ml/datasets/INCLUDE`.

## 2. FDMSE-ISL Dataset
- **Official Page:** https://cs.rkmvu.ac.in/~isl/dataset.html
- **Scope:** 2,002 ISL signs, 40,033 isolated sign videos, 20 deaf native signers, 57 categories.
- **Access Policy:** Restricted academic/research access. Follow the formal request procedure on the official RKMVU/FDMSE page and respect all license terms. Do not redistribute restricted videos.

## 3. Continuous ISL Fingerspelling Dataset
- **Research Page:** https://kirandevraj.github.io/ISL-Fingerspelling/
- **Dataset:** https://huggingface.co/datasets/kirandevraj/ISL-Fingerspelling
- **Scope:** Continuous ISL fingerspelling (alphabet letters), distinct from full word or sentence-level ISL recognition.

## Dataset Validation & Integrity
Use `ml/data/dataset_manager.py` to:
- Detect missing, corrupted, or SHA-256 duplicate video files
- Analyze per-class distribution
- Perform **signer-independent** train/validation/test splitting (`GroupShuffleSplit`) to prevent train/test leakage
