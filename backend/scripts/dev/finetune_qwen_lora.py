"""
QLoRA fine-tune Qwen2.5-7B-Instruct on your SQL/chat/chart task data.

Runs on single consumer GPU (12GB+ VRAM) via 4-bit quant + LoRA adapters.
Input: sql_finetune.jsonl (from extract_training_data.py), one JSON object
per line with a "messages" list (system/user/assistant).

Install:
  pip install torch transformers peft bitsandbytes datasets accelerate --break-system-packages

Usage:
  python finetune_qwen_lora.py --data sql_finetune.jsonl --out ./qwen-sql-lora
"""
import argparse

import torch
from datasets import load_dataset
from transformers import (
    AutoModelForCausalLM,
    AutoTokenizer,
    BitsAndBytesConfig,
    TrainingArguments,
    Trainer,
    DataCollatorForLanguageModeling,
)
from peft import LoraConfig, get_peft_model, prepare_model_for_kbit_training

BASE_MODEL = "Qwen/Qwen2.5-7B-Instruct"


def build_text(example, tokenizer):
    return tokenizer.apply_chat_template(
        example["messages"], tokenize=False, add_generation_prompt=False
    )


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--data", required=True, help="path to jsonl training file")
    ap.add_argument("--out", default="./qwen-sql-lora")
    ap.add_argument("--epochs", type=int, default=3)
    ap.add_argument("--batch_size", type=int, default=2)
    ap.add_argument("--grad_accum", type=int, default=8)
    ap.add_argument("--lr", type=float, default=2e-4)
    args = ap.parse_args()

    tokenizer = AutoTokenizer.from_pretrained(BASE_MODEL)
    if tokenizer.pad_token is None:
        tokenizer.pad_token = tokenizer.eos_token

    bnb_config = BitsAndBytesConfig(
        load_in_4bit=True,
        bnb_4bit_quant_type="nf4",
        bnb_4bit_compute_dtype=torch.bfloat16,
        bnb_4bit_use_double_quant=True,
    )

    model = AutoModelForCausalLM.from_pretrained(
        BASE_MODEL,
        quantization_config=bnb_config,
        device_map="auto",
    )
    model = prepare_model_for_kbit_training(model)

    lora_config = LoraConfig(
        r=16,
        lora_alpha=32,
        target_modules=["q_proj", "k_proj", "v_proj", "o_proj", "gate_proj", "up_proj", "down_proj"],
        lora_dropout=0.05,
        bias="none",
        task_type="CAUSAL_LM",
    )
    model = get_peft_model(model, lora_config)
    model.print_trainable_parameters()

    raw_ds = load_dataset("json", data_files=args.data, split="train")

    def tokenize_fn(example):
        text = build_text(example, tokenizer)
        tokens = tokenizer(text, truncation=True, max_length=2048, padding="max_length")
        tokens["labels"] = tokens["input_ids"].copy()
        return tokens

    tokenized_ds = raw_ds.map(tokenize_fn, remove_columns=raw_ds.column_names)

    training_args = TrainingArguments(
        output_dir=args.out,
        per_device_train_batch_size=args.batch_size,
        gradient_accumulation_steps=args.grad_accum,
        num_train_epochs=args.epochs,
        learning_rate=args.lr,
        bf16=True,
        logging_steps=10,
        save_strategy="epoch",
        report_to=[],
        optim="paged_adamw_8bit",
    )

    trainer = Trainer(
        model=model,
        args=training_args,
        train_dataset=tokenized_ds,
        data_collator=DataCollatorForLanguageModeling(tokenizer, mlm=False),
    )

    trainer.train()
    model.save_pretrained(args.out)
    tokenizer.save_pretrained(args.out)
    print(f"LoRA adapter saved to {args.out}")
    print("Merge + convert to GGUF for Ollama:")
    print(f"  1. merge adapter into base weights (peft merge_and_unload)")
    print(f"  2. convert merged model with llama.cpp convert_hf_to_gguf.py")
    print(f"  3. ollama create qwen-sql-tuned -f Modelfile")


if __name__ == "__main__":
    main()