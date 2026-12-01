#pragma once
#include <juce_audio_processors/juce_audio_processors.h>
#include <array>
#include <atomic>

struct RawMidiMsg
{
    uint8_t status = 0;
    uint8_t d1 = 0;
    uint8_t d2 = 0;
};

class CompositorAudioProcessor : public juce::AudioProcessor
{
public:
    CompositorAudioProcessor();
    ~CompositorAudioProcessor() override = default;

    void prepareToPlay (double sampleRate, int samplesPerBlock) override;
    void releaseResources() override;
    void processBlock (juce::AudioBuffer<float>&, juce::MidiBuffer&) override;

    juce::AudioProcessorEditor* createEditor() override;
    bool hasEditor() const override { return true; }

    const juce::String getName() const override { return "Compositor v1"; }
    bool acceptsMidi() const override { return true; }
    bool producesMidi() const override { return true; }
    bool isMidiEffect() const override { return false; }
    double getTailLengthSeconds() const override { return 0.0; }

    int getNumPrograms() override { return 1; }
    int getCurrentProgram() override { return 0; }
    void setCurrentProgram (int) override {}
    const juce::String getProgramName (int) override { return {}; }
    void changeProgramName (int, const juce::String&) override {}

    void getStateInformation (juce::MemoryBlock& destData) override;
    void setStateInformation (const void* data, int sizeInBytes) override;

    // Cola lock-free de MIDI enviado desde WebView JS -> salida VST3 del DAW
    void pushMidiFromUI (uint8_t status, uint8_t d1, uint8_t d2);

    // Estado serializado de la canción (guardado dentro del proyecto del DAW)
    void setSavedStateJson (const juce::String& json);
    juce::String getSavedStateJson() const;

    // Estado de transporte leído del DAW (AudioPlayHead)
    std::atomic<double> hostBpm { 100.0 };
    std::atomic<int>    hostTsNum { 4 };
    std::atomic<int>    hostTsDen { 4 };
    std::atomic<bool>   hostPlaying { false };

private:
    static constexpr int kMidiFifoSize = 1024;
    juce::AbstractFifo midiFifo { kMidiFifoSize };
    std::array<RawMidiMsg, kMidiFifoSize> midiBuffer {};

    mutable juce::CriticalSection stateLock;
    juce::String savedStateJson;

    JUCE_DECLARE_NON_COPYABLE_WITH_LEAK_DETECTOR (CompositorAudioProcessor)
};

