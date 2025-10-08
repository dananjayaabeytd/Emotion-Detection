from typing import Dict, List, Any, Set
import logging

class ReactionService:
    """Handles emoji reaction suggestions based on emotion predictions"""
    
    def __init__(self, emotion_emoji_mapping: Dict[str, Dict[str, List[str]]]):
        self.emotion_emoji_mapping = emotion_emoji_mapping
        self.logger = logging.getLogger(__name__)
        
        # Define comprehensive emoji mappings
        self.emoji_definitions = {
            # Positive reactions
            "❤️": {"name": "heart", "category": "love", "intensity": "high"},
            "👍": {"name": "thumbs_up", "category": "approval", "intensity": "medium"},
            "😊": {"name": "smiling_face", "category": "joy", "intensity": "medium"},
            "🎉": {"name": "party", "category": "celebration", "intensity": "high"},
            "✨": {"name": "sparkles", "category": "excitement", "intensity": "medium"},
            "😍": {"name": "heart_eyes", "category": "love", "intensity": "high"},
            "🥰": {"name": "smiling_face_with_hearts", "category": "love", "intensity": "high"},
            "💕": {"name": "two_hearts", "category": "love", "intensity": "medium"},
            "🔥": {"name": "fire", "category": "excitement", "intensity": "high"},
            "👏": {"name": "clapping", "category": "approval", "intensity": "high"},
            
            # Supportive reactions
            "🫂": {"name": "people_hugging", "category": "support", "intensity": "high"},
            "💙": {"name": "blue_heart", "category": "support", "intensity": "medium"},
            "💪": {"name": "flexed_biceps", "category": "encouragement", "intensity": "medium"},
            
            # Negative/blocked reactions
            "😂": {"name": "laughing", "category": "humor", "intensity": "high"},
            "😆": {"name": "laughing_squinting", "category": "humor", "intensity": "high"},
            
            # Neutral/thoughtful reactions
            "🤔": {"name": "thinking", "category": "contemplation", "intensity": "low"},
            "💭": {"name": "thought_bubble", "category": "contemplation", "intensity": "low"},
            "😐": {"name": "neutral_face", "category": "neutral", "intensity": "low"},
            "🤷": {"name": "shrug", "category": "uncertainty", "intensity": "low"}
        }
        
        # Emotion-specific reaction rules
        self.emotion_reaction_rules = {
            # Positive emotions - allow most positive reactions
            "joy": {"allowed": ["❤️", "👍", "😊", "🎉", "✨", "😍", "🔥", "👏"], "blocked": []},
            "amusement": {"allowed": ["😂", "😆", "😊", "👍", "🎉", "✨"], "blocked": []},
            "excitement": {"allowed": ["🎉", "🔥", "✨", "😍", "👍", "😊"], "blocked": []},
            "love": {"allowed": ["❤️", "😍", "🥰", "💕", "✨", "👍"], "blocked": []},
            "admiration": {"allowed": ["👏", "✨", "❤️", "👍", "😊"], "blocked": []},
            "gratitude": {"allowed": ["❤️", "👍", "✨", "😊", "👏"], "blocked": []},
            "pride": {"allowed": ["👏", "🔥", "✨", "👍", "😊"], "blocked": []},
            "optimism": {"allowed": ["✨", "👍", "😊", "🎉"], "blocked": []},
            "approval": {"allowed": ["👍", "😊", "✨", "👏"], "blocked": []},
            "caring": {"allowed": ["❤️", "💕", "🫂", "😊"], "blocked": []},
            
            # Negative emotions - only supportive reactions
            "sadness": {"allowed": ["❤️", "🫂", "💙"], "blocked": ["😂", "😆", "🎉", "👍"]},
            "grief": {"allowed": ["❤️", "🫂", "💙"], "blocked": ["😂", "😆", "🎉", "👍", "✨"]},
            "disappointment": {"allowed": ["❤️", "🫂", "💙", "💪"], "blocked": ["😂", "😆", "🎉"]},
            "fear": {"allowed": ["❤️", "🫂", "💙", "💪"], "blocked": ["😂", "😆", "🎉"]},
            "nervousness": {"allowed": ["❤️", "🫂", "💙", "💪"], "blocked": ["😂", "😆", "🎉"]},
            "anger": {"allowed": ["💙", "🫂"], "blocked": ["😂", "😆", "🎉", "❤️"]},
            "annoyance": {"allowed": ["💙", "🫂"], "blocked": ["😂", "😆", "🎉"]},
            "disgust": {"allowed": ["💙", "🫂"], "blocked": ["😂", "😆", "🎉", "❤️"]},
            "embarrassment": {"allowed": ["❤️", "🫂", "💙"], "blocked": ["😂", "😆", "🎉"]},
            "remorse": {"allowed": ["❤️", "🫂", "💙"], "blocked": ["😂", "😆", "🎉"]},
            
            # Neutral/ambiguous emotions - allow most reactions
            "neutral": {"allowed": ["❤️", "👍", "😊", "🎉", "✨", "😂", "🫂", "💙", "🤔", "💭"], "blocked": []},
            "surprise": {"allowed": ["😊", "✨", "🎉", "👍", "🤔"], "blocked": []},
            "realization": {"allowed": ["💭", "🤔", "✨", "👍"], "blocked": []},
            "curiosity": {"allowed": ["🤔", "💭", "👍", "😊"], "blocked": []},
            "confusion": {"allowed": ["🤔", "💭", "🤷", "❤️"], "blocked": []},
            
            # Mixed emotions
            "desire": {"allowed": ["😍", "❤️", "✨", "🔥"], "blocked": []},
            "relief": {"allowed": ["😊", "✨", "❤️", "👍"], "blocked": []},
        }
    
    def suggest_reactions(self, emotion_probabilities: Dict[str, float], 
                         text: str = "", threshold: float = 0.1) -> Dict[str, Any]:
        """Suggest appropriate emoji reactions based on emotion probabilities"""
        
        try:
            # Filter significant emotions
            significant_emotions = {
                emotion: prob for emotion, prob in emotion_probabilities.items()
                if prob >= threshold
            }
            
            if not significant_emotions:
                # Fallback to top emotion
                top_emotion = max(emotion_probabilities, key=emotion_probabilities.get)
                significant_emotions = {top_emotion: emotion_probabilities[top_emotion]}
            
            # Get allowed and blocked reactions
            allowed_reactions = set()
            blocked_reactions = set()
            
            # Process each significant emotion
            for emotion, probability in significant_emotions.items():
                rules = self.emotion_reaction_rules.get(emotion, {"allowed": [], "blocked": []})
                
                # Weight by emotion probability
                for emoji in rules["allowed"]:
                    allowed_reactions.add(emoji)
                
                # Strong negative emotions block more reactions
                if probability > 0.4:
                    for emoji in rules["blocked"]:
                        blocked_reactions.add(emoji)
            
            # Remove blocked reactions from allowed
            final_allowed = allowed_reactions - blocked_reactions
            
            # If no reactions are allowed, provide safe defaults
            if not final_allowed:
                final_allowed = {"❤️", "🫂"}
            
            # Create reaction objects
            reactions = []
            
            # Add allowed reactions
            for emoji in final_allowed:
                emoji_info = self.emoji_definitions.get(emoji, {
                    "name": "unknown", "category": "other", "intensity": "medium"
                })
                
                reactions.append({
                    "emoji": emoji,
                    "name": emoji_info["name"],
                    "allowed": True,
                    "reason": f"Appropriate for detected emotions",
                    "category": emoji_info["category"],
                    "intensity": emoji_info["intensity"]
                })
            
            # Add blocked reactions for explanation
            for emoji in blocked_reactions:
                if emoji in self.emoji_definitions:
                    emoji_info = self.emoji_definitions[emoji]
                    
                    # Determine blocking reason
                    blocking_emotions = []
                    for emotion, prob in significant_emotions.items():
                        rules = self.emotion_reaction_rules.get(emotion, {"blocked": []})
                        if emoji in rules["blocked"]:
                            blocking_emotions.append(emotion)
                    
                    reason = f"Inappropriate due to: {', '.join(blocking_emotions)}"
                    
                    reactions.append({
                        "emoji": emoji,
                        "name": emoji_info["name"],
                        "allowed": False,
                        "reason": reason,
                        "category": emoji_info["category"],
                        "intensity": emoji_info["intensity"]
                    })
            
            # Sort reactions: allowed first, then by category
            reactions.sort(key=lambda x: (not x["allowed"], x["category"], x["intensity"]))
            
            # Generate reasoning
            reasoning = self._generate_reasoning(significant_emotions, len(final_allowed), len(blocked_reactions))
            
            return {
                "reactions": reactions,
                "allowed_count": len(final_allowed),
                "blocked_count": len(blocked_reactions),
                "reasoning": reasoning,
                "significant_emotions": significant_emotions,
                "text_length": len(text)
            }
            
        except Exception as e:
            self.logger.error(f"Failed to suggest reactions: {e}")
            return self._get_fallback_reactions()
    
    def _generate_reasoning(self, significant_emotions: Dict[str, float], 
                          allowed_count: int, blocked_count: int) -> str:
        """Generate human-readable reasoning for reaction suggestions"""
        
        if not significant_emotions:
            return "No significant emotions detected. Showing safe default reactions."
        
        top_emotion = max(significant_emotions, key=significant_emotions.get)
        top_prob = significant_emotions[top_emotion]
        
        emotion_context = self._get_emotion_context(top_emotion, top_prob)
        
        if blocked_count == 0:
            return (f"Detected {emotion_context}. All suggested reactions are appropriate. "
                   f"Showing {allowed_count} suitable emoji reactions.")
        else:
            return (f"Detected {emotion_context}. {blocked_count} reactions blocked "
                   f"to prevent insensitive responses. {allowed_count} supportive reactions available.")
    
    def _get_emotion_context(self, emotion: str, probability: float) -> str:
        """Get descriptive context for an emotion"""
        
        intensity = "strong" if probability > 0.6 else "moderate" if probability > 0.3 else "mild"
        
        emotion_descriptions = {
            "joy": "joyful content",
            "sadness": "sad or distressing content",
            "anger": "angry or frustrated content", 
            "fear": "fearful or anxious content",
            "love": "loving or affectionate content",
            "surprise": "surprising content",
            "disgust": "disgusting or offensive content",
            "neutral": "neutral content"
        }
        
        description = emotion_descriptions.get(emotion, f"{emotion} content")
        return f"{intensity} {description}"
    
    def _get_fallback_reactions(self) -> Dict[str, Any]:
        """Provide fallback reactions when analysis fails"""
        
        safe_reactions = [
            {"emoji": "❤️", "name": "heart", "allowed": True, "reason": "Always appropriate"},
            {"emoji": "👍", "name": "thumbs_up", "allowed": True, "reason": "Generally positive"},
            {"emoji": "🫂", "name": "hug", "allowed": True, "reason": "Supportive"}
        ]
        
        return {
            "reactions": safe_reactions,
            "allowed_count": 3,
            "blocked_count": 0,
            "reasoning": "Emotion analysis failed. Showing safe default reactions.",
            "significant_emotions": {},
            "fallback": True
        }
    
    def get_reaction_guidelines(self) -> Dict[str, Any]:
        """Get explanation of reaction filtering guidelines"""
        
        return {
            "positive_emotions": {
                "description": "Joy, love, excitement, admiration, etc.",
                "typical_reactions": ["❤️", "👍", "😊", "🎉", "✨", "😍", "👏"],
                "blocked_reactions": [],
                "reasoning": "Most reactions are appropriate for positive content"
            },
            "negative_emotions": {
                "description": "Sadness, anger, fear, disgust, etc.", 
                "typical_reactions": ["❤️", "🫂", "💙", "💪"],
                "blocked_reactions": ["😂", "😆", "🎉"],
                "reasoning": "Only supportive reactions to avoid insensitivity"
            },
            "neutral_emotions": {
                "description": "Neutral, surprise, curiosity, confusion",
                "typical_reactions": ["❤️", "👍", "😊", "🤔", "💭"],
                "blocked_reactions": [],
                "reasoning": "Most reactions allowed with contextual awareness"
            },
            "filtering_rules": [
                "Laughing emojis (😂😆) are blocked for sad/distressing content",
                "Celebration emojis (🎉) are blocked for negative emotions",
                "Heart reactions (❤️) are generally always appropriate",
                "Supportive reactions (🫂💙) are prioritized for difficult content",
                "Blocking is stronger for high-confidence negative emotions"
            ]
        }
    
    def analyze_reaction_appropriateness(self, emoji: str, 
                                       emotion_probabilities: Dict[str, float]) -> Dict[str, Any]:
        """Analyze if a specific emoji reaction is appropriate"""
        
        if emoji not in self.emoji_definitions:
            return {
                "emoji": emoji,
                "appropriate": False,
                "reason": "Unknown emoji",
                "confidence": 0.0
            }
        
        # Check against all significant emotions
        blocking_emotions = []
        supporting_emotions = []
        
        for emotion, prob in emotion_probabilities.items():
            if prob > 0.1:  # Consider emotions above 10%
                rules = self.emotion_reaction_rules.get(emotion, {"allowed": [], "blocked": []})
                
                if emoji in rules["blocked"]:
                    blocking_emotions.append((emotion, prob))
                elif emoji in rules["allowed"]:
                    supporting_emotions.append((emotion, prob))
        
        # Calculate appropriateness
        if blocking_emotions:
            # Check if blocking is from high-confidence negative emotions
            strong_blocking = any(prob > 0.4 for _, prob in blocking_emotions)
            
            if strong_blocking:
                return {
                    "emoji": emoji,
                    "appropriate": False,
                    "reason": f"Blocked by strong {blocking_emotions[0][0]} emotion",
                    "confidence": 0.9,
                    "blocking_emotions": [e[0] for e in blocking_emotions]
                }
        
        if supporting_emotions:
            return {
                "emoji": emoji,
                "appropriate": True,
                "reason": f"Supported by {supporting_emotions[0][0]} emotion",
                "confidence": 0.8,
                "supporting_emotions": [e[0] for e in supporting_emotions]
            }
        
        # Neutral case
        return {
            "emoji": emoji,
            "appropriate": True,
            "reason": "No specific support or blocking detected",
            "confidence": 0.5
        }