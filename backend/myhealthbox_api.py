import os
import requests

RAPIDAPI_HOST = "myhealthbox.p.rapidapi.com"
SEARCH_URL = "https://myhealthbox.p.rapidapi.com/product/search"
DOCUMENTS_URL = "https://myhealthbox.p.rapidapi.com/product/documents"

def get_rapidapi_key():
    return os.environ.get("RAPIDAPI_KEY", "")

def enrich_product_details(products: list) -> list:
    """
    Enriches product search results with local purchase locations and therapeutic alternatives
    if the primary drug is not stocked or available.
    """
    enriched = []
    for p in products:
        name_upper = p.get("name", "").upper()
        
        # Default Indian stocking locations & alternatives
        locations = ["Apollo Pharmacy, New Delhi", "MedPlus, Mumbai", "Tata 1mg, Bengaluru", "Wellness Forever, Pune", "Aster Pharmacy, Chennai"]
        alternatives = ["Consult an Indian registered pharmacist for local generic alternatives."]
        
        # Match based on keyword
        if "TYLENOL" in name_upper:
            locations = ["Apollo Pharmacy, Chennai", "MedPlus, Mumbai", "Tata 1mg, Bengaluru", "Wellness Forever, Pune", "Aster Pharmacy, Hyderabad"]
            alternatives = ["Dolo 650 (Paracetamol)", "Calpol 650", "Crocin Pain Relief"]
        elif "TAMIFLU" in name_upper or "OSELTAMIVIR" in name_upper:
            locations = ["Apollo Pharmacy, Hyderabad", "MedPlus, Chennai", "Aster Pharmacy, Bengaluru", "Tata 1mg, New Delhi", "Frank Ross Pharmacy, Kolkata"]
            alternatives = ["Antiflu 75mg (Oseltamivir)", "Fluvir 75mg", "Generic Oseltamivir"]
        elif "PAXLOVID" in name_upper:
            locations = ["Apollo Pharmacy, New Delhi", "Government General Hospital, Mumbai", "Tata 1mg Hub, Bengaluru", "Wellness Forever, Pune"]
            alternatives = ["Paxzen (Nirmatrelvir/Ritonavir)", "Bexovid", "Molnunat (Molnupiravir 200mg)"]
        elif "AMOXIL" in name_upper or "AMOXICILLIN" in name_upper:
            locations = ["Apollo Pharmacy, Chennai", "MedPlus, Hyderabad", "Tata 1mg, Kolkata", "Wellness Forever, Pune", "Frank Ross Pharmacy, New Delhi"]
            alternatives = ["Novamox 500 (Amoxicillin)", "Almox 500", "Mox 500"]
        elif "VENTOLIN" in name_upper or "ALBUTEROL" in name_upper or "PROAIR" in name_upper:
            locations = ["Apollo Pharmacy, Bengaluru", "MedPlus, Chennai", "Wellness Forever, Mumbai", "Tata 1mg, New Delhi", "Aster Pharmacy, Kochi"]
            alternatives = ["Asthalin Inhaler (Albuterol)", "Salbair Inhaler", "Duolin Inhaler (Levosalbutamol/Ipratropium)"]
        elif "IMITREX" in name_upper or "SUMATRIPTAN" in name_upper:
            locations = ["Apollo Pharmacy, Pune", "MedPlus, Hyderabad", "Tata 1mg, Chennai", "Wellness Forever, Mumbai", "Frank Ross Pharmacy, Kolkata"]
            alternatives = ["Suminat 50 (Sumatriptan)", "Migranil", "Vasograin"]
        elif "EXCEDRIN" in name_upper:
            locations = ["Apollo Pharmacy, New Delhi", "MedPlus, Mumbai", "Tata 1mg, Chennai", "Frank Ross Pharmacy, Kolkata", "Wellness Forever, Pune"]
            alternatives = ["Dolo 650", "Saridon", "Crocin Pain Relief"]
        elif "PRILOSEC" in name_upper or "OMEPRAZOLE" in name_upper:
            locations = ["Apollo Pharmacy, Bengaluru", "MedPlus, Chennai", "Wellness Forever, Pune", "Tata 1mg, New Delhi", "Aster Pharmacy, Hyderabad"]
            alternatives = ["Omez 20 (Omeprazole)", "Aciloc 150 (Ranitidine)", "Pantocid 40 (Pantoprazole)"]
        elif "NITROSTAT" in name_upper or "NITROGLYCERIN" in name_upper:
            locations = ["Major Hospital Pharmacies, Mumbai", "Apollo Pharmacy, New Delhi", "MedPlus, Hyderabad", "Tata 1mg, Chennai", "Frank Ross Pharmacy, Kolkata"]
            alternatives = ["Angispan-TR 2.5mg", "Myonit SR", "Sorbitrate (Isosorbide Dinitrate)"]
        elif "PEDIALYTE" in name_upper:
            locations = ["Apollo Pharmacy, New Delhi", "MedPlus, Mumbai", "Tata 1mg, Bengaluru", "Wellness Forever, Pune", "Aster Pharmacy, Chennai"]
            alternatives = ["Electral Powder (ORS)", "Lytely ORS", "Enerzal Rehydration Drink"]
        elif "COENZYME" in name_upper or "COQ10" in name_upper:
            locations = ["Apollo Pharmacy, Bengaluru", "MedPlus, Chennai", "Tata 1mg, New Delhi", "Wellness Forever, Mumbai", "Aster Pharmacy, Hyderabad"]
            alternatives = ["CoQ 100mg Capsules", "Q-Gold", "Generic Coenzyme Q10"]
        elif "SINGULAIR" in name_upper or "MONTELUKAST" in name_upper:
            locations = ["Apollo Pharmacy, Hyderabad", "MedPlus, Pune", "Tata 1mg, Kolkata", "Wellness Forever, Chennai", "Frank Ross Pharmacy, New Delhi"]
            alternatives = ["Montair 10 (Montelukast)", "Telekast 10", "Montek 10"]
        elif "SYMBICORT" in name_upper:
            locations = ["Apollo Pharmacy, Chennai", "MedPlus, Hyderabad", "Tata 1mg, Bengaluru", "Wellness Forever, Mumbai", "Aster Pharmacy, Kochi"]
            alternatives = ["Budecort Rotacaps", "Foracort Inhaler", "Duolin Inhaler"]
            
        p_enriched = p.copy()
        p_enriched["locations"] = locations
        p_enriched["alternatives"] = alternatives
        enriched.append(p_enriched)
        
    return enriched

def search_products(query: str, country: str = "us", lang: str = "en") -> list:
    """
    Search healthcare products or medicines matching the query on MyHealthbox via RapidAPI.
    If no key is configured or the request fails, returns mock data for the query.
    """
    api_key = get_rapidapi_key()
    products = []
    
    if api_key:
        headers = {
            "x-rapidapi-host": RAPIDAPI_HOST,
            "x-rapidapi-key": api_key,
            "Content-Type": "application/json"
        }
        params = {
            "q": query,
            "c": country,
            "l": lang
        }
        try:
            print(f"Querying MyHealthbox API for '{query}'...")
            response = requests.get(SEARCH_URL, headers=headers, params=params, timeout=5)
            response.raise_for_status()
            data = response.json()
            results = data.get("result", [])
            
            for p in results[:3]:
                products.append({
                    "name": p.get("name", "Unknown Product"),
                    "nman_code": p.get("nman_code", ""),
                    "country": p.get("country", country.upper()),
                    "agency": p.get("agency", "FDA"),
                    "id": p.get("id", "")
                })
        except Exception as e:
            print(f"MyHealthbox API search failed: {e}. Falling back to mock product database.")
            products = get_mock_products_for_query(query)
    else:
        products = get_mock_products_for_query(query)
        
    return enrich_product_details(products)

def get_product_documents(nman_code: str) -> list:
    """
    Fetches official documents (leaflets, summaries) for a specific product code.
    """
    api_key = get_rapidapi_key()
    
    if api_key and nman_code:
        headers = {
            "x-rapidapi-host": RAPIDAPI_HOST,
            "x-rapidapi-key": api_key,
            "Content-Type": "application/json"
        }
        params = {
            "nman_code": nman_code
        }
        try:
            print(f"Querying MyHealthbox documents for code '{nman_code}'...")
            response = requests.get(DOCUMENTS_URL, headers=headers, params=params, timeout=5)
            response.raise_for_status()
            data = response.json()
            return data.get("result", [])
        except Exception as e:
            print(f"MyHealthbox documents fetch failed: {e}.")
            
    return get_mock_documents_for_code(nman_code)

def get_mock_products_for_query(query: str) -> list:
    """
    Returns mock medicine suggestions based on the diagnosis query.
    """
    q = query.lower()
    mock_db = {
        "common cold": [
            {"name": "TYLENOL COLD & FLU", "nman_code": "us_ndc_50580-502", "country": "US", "agency": "FDA"},
            {"name": "ADVIL COLD & SINUS", "nman_code": "us_ndc_0573-0195", "country": "US", "agency": "FDA"},
            {"name": "ZICAM COLD REMEDY", "nman_code": "us_ndc_62750-003", "country": "US", "agency": "FDA"}
        ],
        "influenza (flu)": [
            {"name": "TAMIFLU (OSELTAMIVIR PHOSPHATE)", "nman_code": "eu_hum_EMEA_H_C_000471", "country": "US", "agency": "FDA/EMA"},
            {"name": "RELENZA (ZANAMIVIR)", "nman_code": "eu_hum_EMEA_H_C_000252", "country": "US", "agency": "FDA/EMA"},
            {"name": "XOFLUZA (BALOXAVIR MARBOXIL)", "nman_code": "us_ndc_50242-860", "country": "US", "agency": "FDA"}
        ],
        "covid-19": [
            {"name": "PAXLOVID (NIRMATRELVIR/RITONAVIR)", "nman_code": "us_ndc_0069-1085", "country": "US", "agency": "FDA"},
            {"name": "LAGEVRIO (MOLNUPIRAVIR)", "nman_code": "us_ndc_0006-5055", "country": "US", "agency": "FDA"},
            {"name": "VEKLURY (REMDESIVIR)", "nman_code": "eu_hum_EMEA_H_C_005622", "country": "EU", "agency": "EMA"}
        ],
        "pneumonia": [
            {"name": "AMOXIL (AMOXICILLIN)", "nman_code": "us_ndc_0007-3120", "country": "US", "agency": "FDA"},
            {"name": "ZITHROMAX (AZITHROMYCIN)", "nman_code": "us_ndc_0069-3150", "country": "US", "agency": "FDA"},
            {"name": "LEVAQUIN (LEVOFLOXACIN)", "nman_code": "us_ndc_50458-925", "country": "US", "agency": "FDA"}
        ],
        "bronchitis": [
            {"name": "VENTOLIN HFA (ALBUTEROL SULFATE)", "nman_code": "us_ndc_0173-0682", "country": "US", "agency": "FDA"},
            {"name": "TESSALON PERLES (BENZONATATE)", "nman_code": "us_ndc_0069-3680", "country": "US", "agency": "FDA"},
            {"name": "DELSYM (DEXTROMETHORPHAN POLISTIREX)", "nman_code": "us_ndc_63824-222", "country": "US", "agency": "FDA"}
        ],
        "migraine": [
            {"name": "IMITREX (SUMATRIPTAN SUCCINATE)", "nman_code": "us_ndc_0173-0734", "country": "US", "agency": "FDA"},
            {"name": "EXCEDRIN MIGRAINE (ACETAMINOPHEN/ASPIRIN/CAFFEINE)", "nman_code": "us_ndc_0067-2045", "country": "US", "agency": "FDA"},
            {"name": "NURTEC ODT (RIMEPAGANT)", "nman_code": "us_ndc_72618-3000", "country": "US", "agency": "FDA"}
        ],
        "tension headache": [
            {"name": "EXCEDRIN TENSION HEADACHE", "nman_code": "us_ndc_0067-2005", "country": "US", "agency": "FDA"},
            {"name": "MOTRIN IB (IBUPROFEN)", "nman_code": "us_ndc_50580-450", "country": "US", "agency": "FDA"},
            {"name": "ALEVE (NAPROXEN SODIUM)", "nman_code": "us_ndc_0026-6200", "country": "US", "agency": "FDA"}
        ],
        "gerd (reflux)": [
            {"name": "PRILOSEC OTC (OMEPRAZOLE)", "nman_code": "us_ndc_37000-455", "country": "US", "agency": "FDA"},
            {"name": "NEXIUM (ESOMEPRAZOLE MAGNESIUM)", "nman_code": "us_ndc_0186-5020", "country": "US", "agency": "FDA"},
            {"name": "TUMS ULTRA STRENGTH (CALCIUM CARBONATE)", "nman_code": "us_ndc_0067-7500", "country": "US", "agency": "FDA"}
        ],
        "angina": [
            {"name": "NITROSTAT (NITROGLYCERIN SUBLINGUAL)", "nman_code": "us_ndc_0071-0418", "country": "US", "agency": "FDA"},
            {"name": "TENORMIN (ATENOLOL)", "nman_code": "us_ndc_0310-0105", "country": "US", "agency": "FDA"},
            {"name": "PLAVIX (CLOPIDOGREL BISULFATE)", "nman_code": "us_ndc_0024-4700", "country": "US", "agency": "FDA"}
        ],
        "food poisoning": [
            {"name": "PEDIALYTE ELECTROLYTE SOLUTION", "nman_code": "us_ndc_70074-330", "country": "US", "agency": "FDA"},
            {"name": "PEPTO-BISMOL (BISMUTH SUBSALICYLATE)", "nman_code": "us_ndc_37000-015", "country": "US", "agency": "FDA"},
            {"name": "IMODIUM A-D (LOPERAMIDE HCL)", "nman_code": "us_ndc_50580-220", "country": "US", "agency": "FDA"}
        ],
        "chronic fatigue syndrome": [
            {"name": "COENZYME Q10 DIETARY SUPPLEMENT", "nman_code": "us_ndc_0000-c010", "country": "US", "agency": "FDA"},
            {"name": "MELATONIN SLEEP AID", "nman_code": "us_ndc_0000-m300", "country": "US", "agency": "FDA"},
            {"name": "CENTRUM MULTIVITAMIN", "nman_code": "us_ndc_0067-1000", "country": "US", "agency": "FDA"}
        ],
        "asthma": [
            {"name": "VENTOLIN HFA (ALBUTEROL SULFATE)", "nman_code": "us_ndc_0173-0682", "country": "US", "agency": "FDA"},
            {"name": "SINGULAIR (MONTELUKAST SODIUM)", "nman_code": "us_ndc_0006-3841", "country": "US", "agency": "FDA"},
            {"name": "SYMBICORT (BUDESONIDE/FORMOTEROL)", "nman_code": "us_ndc_0186-0370", "country": "US", "agency": "FDA"}
        ]
    }
    
    for key, products in mock_db.items():
        if key in q or q in key:
            return products
            
    return [
        {"name": "GENERIC ACETAMINOPHEN (TREATMENT AID)", "nman_code": "us_ndc_50580-100", "country": "US", "agency": "FDA"},
        {"name": "MULTIVITAMIN SUPPORTIVE FORMULA", "nman_code": "us_ndc_0000-1111", "country": "US", "agency": "FDA"}
    ]

def get_mock_documents_for_code(nman_code: str) -> list:
    return [
        {
            "title": "Patient Information Leaflet (PIL) - Safe Usage and Dosage",
            "url": "https://www.fda.gov/drugs",
            "type": "PIL",
            "lang": "en",
            "date": "2024-01-12"
        },
        {
            "title": "Summary of Product Characteristics (SmPC) - Clinical Guidelines",
            "url": "https://www.ema.europa.eu",
            "type": "SmPC",
            "lang": "en",
            "date": "2023-11-05"
        }
    ]
