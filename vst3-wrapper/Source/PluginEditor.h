#pragma once
#include <juce_gui_extra/juce_gui_extra.h>
#include "PluginProcessor.h"

class CompositorAudioProcessorEditor : public juce::AudioProcessorEditor,
                                       private juce::Timer
{
public:
    explicit CompositorAudioProcessorEditor (CompositorAudioProcessor&);
    ~CompositorAudioProcessorEditor() override = default;

    void resized() override;

private:
    void timerCallback() override;
    std::optional<juce::WebBrowserComponent::Resource> getWebResource (const juce::String& urlPath);

    CompositorAudioProcessor& processor;
    std::unique_ptr<juce::WebBrowserComponent> webView;

    double lastBpm = -1.0;
    int    lastNum = -1;
    int    lastDen = -1;
    bool   lastPlaying = false;

    JUCE_DECLARE_NON_COPYABLE_WITH_LEAK_DETECTOR (CompositorAudioProcessorEditor)
};

