"use client";

import { useState, useCallback } from "react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardAction,
} from "@/components/ui/card";
import { ScoreBadge } from "@/components/score-badge";
import { scoreText } from "@/lib/actions";
import type { ScoreResult } from "@/lib/schemas";

export function Humanizer() {
  const [inputText, setInputText] = useState("");
  const [originalScore, setOriginalScore] = useState<ScoreResult | null>(null);
  const [humanizedText, setHumanizedText] = useState("");
  const [humanizedScore, setHumanizedScore] = useState<ScoreResult | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [isStreaming, setIsStreaming] = useState(false);

  const handleHumanize = useCallback(async () => {
    if (!inputText.trim() || isProcessing) return;

    setIsProcessing(true);
    setHumanizedText("");
    setHumanizedScore(null);
    setOriginalScore(null);

    try {
      // Step 1: Score the original text
      const origScore = await scoreText(inputText);
      setOriginalScore(origScore);

      // Step 2: Stream the humanized text
      setIsStreaming(true);
      const response = await fetch("/api/humanize", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: inputText }),
      });

      if (!response.ok) throw new Error("Humanize request failed");

      const reader = response.body?.getReader();
      const decoder = new TextDecoder();
      let fullText = "";

      if (reader) {
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          const chunk = decoder.decode(value, { stream: true });
          fullText += chunk;
          setHumanizedText(fullText);
        }
      }
      setIsStreaming(false);

      // Step 3: Score the humanized text
      if (fullText.trim()) {
        const newScore = await scoreText(fullText);
        setHumanizedScore(newScore);
      }
    } catch (error) {
      console.error("Humanize error:", error);
    } finally {
      setIsProcessing(false);
      setIsStreaming(false);
    }
  }, [inputText, isProcessing]);

  const handleReset = useCallback(() => {
    setInputText("");
    setOriginalScore(null);
    setHumanizedText("");
    setHumanizedScore(null);
  }, []);

  const handleCopy = useCallback(async () => {
    if (humanizedText) {
      await navigator.clipboard.writeText(humanizedText);
    }
  }, [humanizedText]);

  return (
    <div className="space-y-6">
      {/* Original Text Section */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Original Text</CardTitle>
          {originalScore && (
            <CardAction>
              <ScoreBadge {...originalScore} />
            </CardAction>
          )}
        </CardHeader>
        <CardContent>
          <Textarea
            placeholder="Paste your AI-generated text here..."
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
            className="min-h-[200px] resize-y font-mono text-sm"
            disabled={isProcessing}
          />
        </CardContent>
      </Card>

      {/* Humanize Button */}
      <div className="flex justify-center">
        <Button
          size="lg"
          onClick={handleHumanize}
          disabled={!inputText.trim() || isProcessing}
        >
          {isProcessing ? "Processing..." : "Humanize"}
        </Button>
      </div>

      {/* Humanized Text Section */}
      {(humanizedText || isStreaming) && (
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Humanized Text</CardTitle>
            <CardAction>
              {humanizedScore && <ScoreBadge {...humanizedScore} />}
              {isStreaming && !humanizedScore && (
                <span className="text-sm text-muted-foreground animate-pulse">
                  Streaming...
                </span>
              )}
            </CardAction>
          </CardHeader>
          <CardContent>
            <div className="rounded-md border bg-muted/50 p-4 min-h-[200px]">
              <div className="prose prose-sm prose-invert max-w-none whitespace-pre-wrap">
                {humanizedText}
              </div>
            </div>
            <div className="mt-4 flex gap-3">
              <Button variant="outline" size="sm" onClick={handleCopy}>
                Copy
              </Button>
              <Button variant="ghost" size="sm" onClick={handleReset}>
                Reset
              </Button>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
